package com.campuscart;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Page shells + CartBuddy phrasing endpoint. Real auth/data/messaging
 * run client-side against Firebase (campuscart-8bca8) under the
 * published Firestore rules, so there is no server-side demo data
 * left to test — these tests pin that: no demo banner, no demo
 * accounts, no seeded listings in served pages.
 */
@SpringBootTest
@AutoConfigureMockMvc
class CampusCartTests {
    @Autowired MockMvc mvc;

    @Test void keyPagesLoad() throws Exception {
        for (String path : new String[]{"/", "/marketplace", "/login", "/signup",
                "/verify-email", "/forgot-password", "/dashboard", "/listings/new",
                "/my-listings", "/wishlist", "/messages", "/transactions",
                "/notifications", "/settings", "/admin", "/product/abc123", "/seller/xyz789"}) {
            mvc.perform(get(path)).andExpect(status().isOk())
               .andExpect(content().string(containsString("CampusCart")));
        }
    }

    @Test void noDemoOrSampleContentServed() throws Exception {
        for (String path : new String[]{"/", "/marketplace", "/login", "/signup", "/dashboard"}) {
            mvc.perform(get(path)).andExpect(status().isOk())
               .andExpect(content().string(not(containsString("demo1234"))))
               .andExpect(content().string(not(containsString("campuscart.demo"))))
               .andExpect(content().string(not(containsString("sample listings"))))
               .andExpect(content().string(not(containsString("Demo mode"))));
        }
    }

    @Test void firebaseWiringPresent() throws Exception {
        mvc.perform(get("/js/firebase-config.js")).andExpect(status().isOk())
           .andExpect(content().string(containsString("campuscart-8bca8")));
        mvc.perform(get("/js/app.js")).andExpect(status().isOk())
           .andExpect(content().string(containsString("sendEmailVerification")))
           .andExpect(content().string(containsString("onSnapshot")))
           .andExpect(content().string(containsString("createUserWithEmailAndPassword")))
           // Signed-in students opening the guest landing (root)
           // are redirected to their dashboard; login lands there too.
           .andExpect(content().string(containsString(
               "if (me && page === \"index\")")))
           .andExpect(content().string(containsString(
               "location.replace(me.emailVerified ? \"/dashboard\" : \"/verify-email\")")))
           .andExpect(content().string(containsString(
               "location.href = cred.user.emailVerified ? next : \"/verify-email\"")));
        mvc.perform(get("/css/app.css")).andExpect(status().isOk())
           .andExpect(content().string(containsString("bottom-nav")));
    }

    @Test void catalogueAiMatchingAndThemePresent() throws Exception {
        mvc.perform(get("/js/app.js")).andExpect(status().isOk())
           .andExpect(content().string(not(containsString("Faculty showcase"))))
           .andExpect(content().string(not(containsString("showcase products"))))
           .andExpect(content().string(containsString("Publish all products")))
           .andExpect(content().string(containsString("Profile Settings / Edit Profile")))
           .andExpect(content().string(containsString("profileMenu")))
           .andExpect(content().string(containsString("Edit Profile")))
           .andExpect(content().string(containsString("Continue posting instead")))
           .andExpect(content().string(containsString("AI found sellers with this exact product")))
           .andExpect(content().string(containsString("matchSellers")))
           .andExpect(content().string(containsString("/images/hero-campus.jpg")))
           .andExpect(content().string(containsString("profileImage")))
           .andExpect(content().string(containsString("startChatWith")));
        mvc.perform(get("/")).andExpect(status().isOk())
           .andExpect(content().string(containsString("themeToggle")))
           .andExpect(content().string(containsString("campuscart-theme")))
           .andExpect(content().string(containsString("prefers-color-scheme")));
        mvc.perform(get("/css/app.css")).andExpect(status().isOk())
           .andExpect(content().string(containsString("data-theme=\"dark\"")))
           .andExpect(content().string(containsString("--cream:#00022e")));
        mvc.perform(get("/images/hero-campus.jpg")).andExpect(status().isOk());
    }

    @Test void landingPageIsSimple() throws Exception {
        // Focused landing: two-line headline, Explore Categories,
        // How CampusCart Works, Recently Listed (real Firestore
        // listings only), small final CTA. No announcement bar,
        // carousel dots on the landing.
        mvc.perform(get("/")).andExpect(status().isOk())
           .andExpect(content().string(containsString("mainnav")))
           .andExpect(content().string(containsString("hamburger")))
           .andExpect(content().string(not(containsString("Campus-verified students only"))))
           .andExpect(content().string(not(containsString("All Categories"))))
           .andExpect(content().string(not(containsString("Faculty showcase"))))
           .andExpect(content().string(not(containsString("href=\"#\""))));
        mvc.perform(get("/js/app.js")).andExpect(status().isOk())
           .andExpect(content().string(containsString("<span>Your Campus.</span><span>Your Marketplace.</span>")))
           .andExpect(content().string(containsString("Explore Categories")))
           .andExpect(content().string(containsString("Books & Academic Materials")))
           .andExpect(content().string(containsString("/marketplace?category=")))
           .andExpect(content().string(containsString("How CampusCart Works")))
           .andExpect(content().string(containsString("Discover &amp; Trade")))
           .andExpect(content().string(containsString("Recently Listed")))
           .andExpect(content().string(containsString("No listings yet.")))
           .andExpect(content().string(containsString("Be the first student to post an item on CampusCart.")))
           .andExpect(content().string(containsString("Have something to sell?")))
           .andExpect(content().string(containsString("Get Started")))
           .andExpect(content().string(containsString("hero-search")))
           .andExpect(content().string(containsString("Email-verified students")))
           .andExpect(content().string(containsString("landing-hero")))
           .andExpect(content().string(not(containsString("Top Picks For You"))))
           .andExpect(content().string(not(containsString("heroDots"))))
           .andExpect(content().string(not(containsString("cat-circles"))))
           .andExpect(content().string(not(containsString("href=\"#\""))));
        mvc.perform(get("/css/app.css")).andExpect(status().isOk())
           .andExpect(content().string(containsString(".landing-hero")))
           .andExpect(content().string(containsString("height:100svh")))
           .andExpect(content().string(containsString(".cat-grid")))
           .andExpect(content().string(containsString(".step-card")))
           .andExpect(content().string(containsString(".hamburger")));
    }

    @Test void guestExploreExperience() throws Exception {
        // Guests get "Explore" nav/footer + a separate discovery
        // layout; signed-in students keep "Marketplace" (relabelled
        // in renderHeader from auth state). Publish banner is
        // signed-in only; guest actions prompt sign-in.
        mvc.perform(get("/marketplace")).andExpect(status().isOk())
           .andExpect(content().string(containsString("nav-market")))
           .andExpect(content().string(containsString(">Explore</a>")));
        mvc.perform(get("/js/app.js")).andExpect(status().isOk())
           .andExpect(content().string(containsString("Explore Products")))
           .andExpect(content().string(containsString("Discover items shared by university students across campus.")))
           .andExpect(content().string(containsString("All Products")))
           .andExpect(content().string(containsString("renderExplore")))
           .andExpect(content().string(containsString("if (!me && !optimistic) return renderExplore(el);")))
           .andExpect(content().string(containsString("Sign in to chat")))
           .andExpect(content().string(containsString("browsing is free")))
           .andExpect(content().string(containsString("\"Marketplace\" : \"Explore\"")));
        mvc.perform(get("/css/app.css")).andExpect(status().isOk())
           .andExpect(content().string(containsString(".explore-grid")))
           .andExpect(content().string(containsString(".xcard")));
    }

    @Test void noBlankBodyWhileLoading() throws Exception {
        // Every page shell server-renders a loading skeleton inside
        // <main> so navigation never shows header+footer around an
        // empty body while JS/Firebase load; JS preloads in parallel
        // and fonts must not block paint via CSS @import.
        for (String path : new String[]{"/", "/marketplace", "/login", "/signup",
                "/dashboard", "/my-listings", "/messages", "/settings",
                "/product/item-c-book", "/seller/xyz789"}) {
            mvc.perform(get(path)).andExpect(status().isOk())
               .andExpect(content().string(containsString("class=\"skel\"")))
               .andExpect(content().string(containsString("modulepreload")));
        }
        mvc.perform(get("/css/app.css")).andExpect(status().isOk())
           .andExpect(content().string(not(containsString("@import url"))))
           .andExpect(content().string(containsString(".skel-grid")))
           .andExpect(content().string(containsString("--cream:#ede8d0")));
        mvc.perform(get("/js/app.js")).andExpect(status().isOk())
           .andExpect(content().string(containsString("profilePromise")))
           .andExpect(content().string(containsString("renderHeaderPlaceholder")));
    }

    @Test void cartBuddyPhrasingHonestWithoutGeminiKey() throws Exception {
        mvc.perform(post("/api/cartbuddy").contentType(MediaType.APPLICATION_JSON)
                .content("{\"message\":\"Java book under 500\",\"listings\":[]}"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.geminiConfigured").value(false))
           .andExpect(jsonPath("$.geminiUsed").value(false));
    }
}
