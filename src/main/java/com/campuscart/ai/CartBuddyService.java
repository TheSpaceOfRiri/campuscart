package com.campuscart.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * CartBuddy phrasing only. The browser searches the real Firestore
 * listings and sends the matches here; this service never invents
 * listings, prices or sellers — the AI only phrases/ranks over the
 * exact matches passed in, and local scoring stays the ground truth
 * for the seller-recommendation popup.
 *
 * Provider chain (server-side only, keys from environment variables):
 *   1. Gemini  (GEMINI_API_KEY, optional GEMINI_MODEL)
 *   2. Groq    (GROQ_API_KEY,   optional GROQ_MODEL)
 *   3. Local fallback — reply is null and the client shows its own
 *      live-search summary with a plain "AI not configured" note.
 * A provider that errors, times out (~8s) or is rate-limited falls
 * through to the next one. Keys are never logged or sent to the
 * browser. Messaging does not use this service at all — chat is
 * Firestore real-time and needs no AI API.
 */
@Service
public class CartBuddyService {
    private static final Logger log = LoggerFactory.getLogger(CartBuddyService.class);
    static final Duration TIMEOUT = Duration.ofSeconds(8);

    /** One AI phrasing provider. Implementations must not log keys. */
    interface AiProvider {
        String name();
        boolean configured();
        String complete(String prompt) throws Exception;
    }

    /** Minimal HTTP seam so tests can stub provider calls offline. */
    interface AiHttpTransport {
        HttpResponse<String> send(HttpRequest request) throws Exception;
    }

    private final List<AiProvider> providers;

    @Autowired
    public CartBuddyService(
            @Value("${campuscart.gemini.api-key:}") String geminiKey,
            @Value("${campuscart.gemini.model:gemini-3.5-flash-lite}") String geminiModel,
            @Value("${campuscart.groq.api-key:}") String groqKey,
            @Value("${campuscart.groq.model:openai/gpt-oss-20b}") String groqModel) {
        this(List.of(
                new GeminiProvider(geminiKey, geminiModel, realTransport()),
                new GroqProvider(groqKey, groqModel, realTransport())));
    }

    CartBuddyService(List<AiProvider> providers) {
        this.providers = providers;
    }

    private static AiHttpTransport realTransport() {
        HttpClient client = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();
        return req -> client.send(req, HttpResponse.BodyHandlers.ofString());
    }

    public record Listing(String id, String title, long price, String condition,
                          String university, String category, String listingType) {}

    /** provider is "gemini", "groq", or null when local fallback was used. */
    public record Result(String reply, String provider, boolean aiConfigured) {
        public boolean aiUsed() { return provider != null; }
        // Backwards-compatible accessors for the existing API fields.
        public boolean geminiUsed() { return "gemini".equals(provider); }
        public boolean geminiConfigured() { return aiConfigured; }
    }

    public boolean aiConfigured() {
        return providers.stream().anyMatch(AiProvider::configured);
    }

    /** Phrase a CartBuddy chat reply grounded in the found listings. */
    public Result phrase(String message, List<Listing> found) {
        String msg = clean(message, 500);
        String prompt = "You are CartBuddy, the friendly assistant of CampusCart, a university "
                + "marketplace in Bangladesh (prices in ৳) where students buy, sell, rent, "
                + "exchange and give away items. Chat naturally and warmly like a helpful "
                + "campus friend: greet back, enjoy small talk, answer questions about how "
                + "CampusCart works (posting, buying, renting, messaging sellers, email "
                + "verification), and help students find things. Keep replies short (1-3 "
                + "sentences) and end with a helpful question when it fits. When the student "
                + "is looking for an item, use ONLY the grounded search results below — never "
                + "invent listings, prices or sellers; if there are no results for an item "
                + "search, say so kindly and suggest browsing categories or posting a Buy/"
                + "Borrow request. For pure conversation (hi, thanks, jokes, how are you) "
                + "just chat — do not mention listings or search results at all."
                + "\n\nGrounded search results:"
                + grounded(found) + "\n\nStudent asked: " + msg;
        return runChain(prompt);
    }

    /**
     * Phrase the seller-recommendation popup intro. The matches were
     * already chosen and ranked by local scoring in the browser; the
     * AI only writes one friendly sentence about them.
     */
    public Result phraseRecommendation(String title, String listingType, List<Listing> matches) {
        String wanted = clean(title, 200);
        String intent = "Borrow".equalsIgnoreCase(listingType) ? "borrow" : "buy";
        String prompt = "You are CartBuddy, the friendly assistant of CampusCart, a university "
                + "marketplace in Bangladesh (prices in ৳). A student wants to " + intent + " \""
                + wanted + "\". The sellers below were matched by the system from real listings. "
                + "Write ONE short friendly sentence introducing them, mentioning only products, "
                + "prices and universities that appear below — never invent listings, prices or "
                + "sellers. Do not list every item.\n\nMatched listings:" + grounded(matches);
        return runChain(prompt);
    }

    private Result runChain(String prompt) {
        if (!aiConfigured()) return new Result(null, null, false);
        for (AiProvider p : providers) {
            if (!p.configured()) continue;
            try {
                String text = p.complete(prompt);
                if (text != null && !text.isBlank())
                    return new Result(text.trim(), p.name(), true);
                log.warn("{} returned an empty reply, trying next provider", p.name());
            } catch (Exception e) {
                // Message only — never the key, headers or request body.
                log.warn("{} call failed ({}), trying next provider", p.name(), e.getMessage());
            }
        }
        return new Result(null, null, true);
    }

    private static String clean(String s, int max) {
        String v = s == null ? "" : s.trim();
        return v.length() > max ? v.substring(0, max) : v;
    }

    private static String grounded(List<Listing> found) {
        if (found == null || found.isEmpty()) return "\n(no matching listings)";
        StringBuilder sb = new StringBuilder();
        for (Listing p : found)
            sb.append("\n• ").append(p.title()).append(" — ৳").append(p.price())
              .append(" (").append(p.condition()).append(", ").append(p.university())
              .append(", ").append(p.listingType()).append(")");
        return sb.toString();
    }

    static final class GeminiProvider implements AiProvider {
        private final String key, model;
        private final AiHttpTransport transport;
        private final ObjectMapper mapper = new ObjectMapper();

        GeminiProvider(String key, String model, AiHttpTransport transport) {
            this.key = key; this.model = model; this.transport = transport;
        }
        public String name() { return "gemini"; }
        public boolean configured() { return key != null && !key.isBlank(); }

        public String complete(String prompt) throws Exception {
            Map<String, Object> body = Map.of("contents",
                    List.of(Map.of("parts", List.of(Map.of("text", prompt)))));
            HttpRequest req = HttpRequest.newBuilder(
                            URI.create("https://generativelanguage.googleapis.com/v1beta/models/"
                                    + model + ":generateContent"))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", key)
                    .timeout(TIMEOUT)
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();
            HttpResponse<String> res = transport.send(req);
            if (res.statusCode() != 200)
                throw new RuntimeException("Gemini HTTP " + res.statusCode());
            JsonNode node = mapper.readTree(res.body());
            return node.path("candidates").path(0).path("content").path("parts")
                    .path(0).path("text").asText("");
        }
    }

    static final class GroqProvider implements AiProvider {
        private final String key, model;
        private final AiHttpTransport transport;
        private final ObjectMapper mapper = new ObjectMapper();

        GroqProvider(String key, String model, AiHttpTransport transport) {
            this.key = key; this.model = model; this.transport = transport;
        }
        public String name() { return "groq"; }
        public boolean configured() { return key != null && !key.isBlank(); }

        public String complete(String prompt) throws Exception {
            Map<String, Object> body = Map.of(
                    "model", model,
                    "messages", List.of(Map.of("role", "user", "content", prompt)),
                    "temperature", 0.4,
                    "max_tokens", 400);
            HttpRequest req = HttpRequest.newBuilder(
                            URI.create("https://api.groq.com/openai/v1/chat/completions"))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + key)
                    // Groq sits behind Cloudflare, which 403s requests
                    // without a User-Agent (Java sends none by default).
                    .header("User-Agent", "CampusCart/1.0")
                    .timeout(TIMEOUT)
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();
            HttpResponse<String> res = transport.send(req);
            if (res.statusCode() != 200)
                throw new RuntimeException("Groq HTTP " + res.statusCode());
            JsonNode node = mapper.readTree(res.body());
            return node.path("choices").path(0).path("message").path("content").asText("");
        }
    }
}
