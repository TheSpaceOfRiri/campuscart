package com.campuscart.controller;

import com.campuscart.ai.CartBuddyService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final CartBuddyService buddy;

    public ApiController(CartBuddyService buddy) { this.buddy = buddy; }

    public record CartBuddyRequest(String message, List<CartBuddyService.Listing> listings) {}
    public record RecommendationRequest(String title, String listingType,
                                        List<CartBuddyService.Listing> listings) {}

    /**
     * The browser searches real Firestore listings and sends matches;
     * the server only phrases the reply (Gemini, then Groq, then local
     * fallback) when a provider key is configured.
     */
    @PostMapping("/cartbuddy")
    public Map<String, Object> cartBuddy(@RequestBody CartBuddyRequest req) {
        return result(buddy.phrase(req.message(), limit(req.listings())));
    }

    /**
     * Phrases the seller-recommendation popup intro. Matches are chosen
     * and ranked by local scoring in the browser — ground truth stays
     * local; the AI only writes the intro sentence.
     */
    @PostMapping("/recommendations/phrase")
    public Map<String, Object> recommendationPhrase(@RequestBody RecommendationRequest req) {
        return result(buddy.phraseRecommendation(req.title(), req.listingType(),
                limit(req.listings())));
    }

    private static List<CartBuddyService.Listing> limit(List<CartBuddyService.Listing> in) {
        return in == null ? List.of() : in.stream().limit(5).toList();
    }

    private static Map<String, Object> result(CartBuddyService.Result r) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("reply", r.reply() == null ? "" : r.reply());
        out.put("provider", r.provider() == null ? "" : r.provider());
        out.put("aiUsed", r.aiUsed());
        out.put("aiConfigured", r.aiConfigured());
        // Backwards-compatible fields for older clients.
        out.put("geminiUsed", r.geminiUsed());
        out.put("geminiConfigured", r.geminiConfigured());
        return out;
    }
}
