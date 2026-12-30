package com.campuscart.ai;

import org.junit.jupiter.api.Test;

import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

/** Provider-chain tests with stubbed providers/transport — no keys, no network. */
class CartBuddyServiceTests {

    private static CartBuddyService.AiProvider stub(String name, boolean configured,
            java.util.concurrent.Callable<String> behaviour) {
        return new CartBuddyService.AiProvider() {
            public String name() { return name; }
            public boolean configured() { return configured; }
            public String complete(String prompt) throws Exception { return behaviour.call(); }
        };
    }

    private static List<CartBuddyService.Listing> oneListing() {
        return List.of(new CartBuddyService.Listing("1", "Java Programming Book",
                650, "Like New", "University of Dhaka", "Books & Academic", "Sell"));
    }

    @Test void noKeysFallsBackLocallyAndSaysNotConfigured() {
        var svc = new CartBuddyService(List.of(
                stub("gemini", false, () -> { throw new AssertionError("must not call"); }),
                stub("groq", false, () -> { throw new AssertionError("must not call"); })));
        var r = svc.phrase("Java book", oneListing());
        assertNull(r.reply());
        assertNull(r.provider());
        assertFalse(r.aiUsed());
        assertFalse(r.aiConfigured());
    }

    @Test void geminiFirstWhenItSucceeds() {
        var svc = new CartBuddyService(List.of(
                stub("gemini", true, () -> "Gemini reply"),
                stub("groq", true, () -> { throw new AssertionError("must not call"); })));
        var r = svc.phrase("Java book", oneListing());
        assertEquals("Gemini reply", r.reply());
        assertEquals("gemini", r.provider());
        assertTrue(r.geminiUsed());
    }

    @Test void geminiFailureFallsBackToGroq() {
        var svc = new CartBuddyService(List.of(
                stub("gemini", true, () -> { throw new RuntimeException("Gemini HTTP 429"); }),
                stub("groq", true, () -> "Groq reply")));
        var r = svc.phrase("Java book", oneListing());
        assertEquals("Groq reply", r.reply());
        assertEquals("groq", r.provider());
        assertTrue(r.aiUsed());
        assertFalse(r.geminiUsed());
        assertTrue(r.aiConfigured());
    }

    @Test void groqOnlyConfiguredIsUsed() {
        var svc = new CartBuddyService(List.of(
                stub("gemini", false, () -> { throw new AssertionError("must not call"); }),
                stub("groq", true, () -> "Groq only")));
        assertEquals("groq", svc.phraseRecommendation("C Programming Book", "Buy",
                oneListing()).provider());
    }

    @Test void allProvidersFailingFallsBackLocallyButConfigured() {
        var svc = new CartBuddyService(List.of(
                stub("gemini", true, () -> { throw new RuntimeException("Gemini HTTP 500"); }),
                stub("groq", true, () -> "")));
        var r = svc.phrase("Java book", oneListing());
        assertNull(r.reply());
        assertNull(r.provider());
        assertTrue(r.aiConfigured());
    }

    @Test void groqProviderSendsBearerAndParsesReply() throws Exception {
        AtomicReference<HttpRequest> seen = new AtomicReference<>();
        var transport = (CartBuddyService.AiHttpTransport) req -> {
            seen.set(req);
            return fakeResponse(200,
                "{\"choices\":[{\"message\":{\"content\":\"Hello from Groq\"}}]}");
        };
        var groq = new CartBuddyService.GroqProvider("test-key", "openai/gpt-oss-20b", transport);
        assertTrue(groq.configured());
        assertEquals("Hello from Groq", groq.complete("prompt"));
        assertEquals("api.groq.com", seen.get().uri().getHost());
        assertEquals("Bearer test-key",
                seen.get().headers().firstValue("Authorization").orElse(""));
        // Cloudflare in front of Groq 403s requests with no User-Agent.
        assertFalse(seen.get().headers().firstValue("User-Agent").orElse("").isBlank());
        assertEquals(CartBuddyService.TIMEOUT, seen.get().timeout().orElse(null));
    }

    @Test void geminiProviderSendsApiKeyHeaderAndParsesReply() throws Exception {
        AtomicReference<HttpRequest> seen = new AtomicReference<>();
        var transport = (CartBuddyService.AiHttpTransport) req -> {
            seen.set(req);
            return fakeResponse(200,
                "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"Hello from Gemini\"}]}}]}");
        };
        var gemini = new CartBuddyService.GeminiProvider("test-key", "gemini-3.5-flash-lite", transport);
        assertEquals("Hello from Gemini", gemini.complete("prompt"));
        assertEquals("generativelanguage.googleapis.com", seen.get().uri().getHost());
        assertTrue(seen.get().uri().getPath().contains("gemini-3.5-flash-lite"));
        assertEquals("test-key", seen.get().headers().firstValue("x-goog-api-key").orElse(""));
    }

    @Test void blankKeysAreNotConfigured() {
        assertFalse(new CartBuddyService.GeminiProvider(" ", "m", req -> null).configured());
        assertFalse(new CartBuddyService.GroqProvider(null, "m", req -> null).configured());
    }

    private static HttpResponse<String> fakeResponse(int status, String body) {
        return new HttpResponse<>() {
            public int statusCode() { return status; }
            public HttpRequest request() { return null; }
            public java.util.Optional<HttpResponse<String>> previousResponse() {
                return java.util.Optional.empty(); }
            public java.net.http.HttpHeaders headers() {
                return java.net.http.HttpHeaders.of(java.util.Map.of(), (a, b) -> true); }
            public String body() { return body; }
            public java.util.Optional<javax.net.ssl.SSLSession> sslSession() {
                return java.util.Optional.empty(); }
            public java.net.URI uri() { return java.net.URI.create("https://example.invalid"); }
            public java.net.http.HttpClient.Version version() { return java.net.http.HttpClient.Version.HTTP_1_1; }
        };
    }
}
