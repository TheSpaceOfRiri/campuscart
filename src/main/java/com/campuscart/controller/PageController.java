package com.campuscart.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

/**
 * Serves the page shells. All marketplace data, authentication and
 * real-time messaging run in the browser against Firebase Auth +
 * Cloud Firestore (project campuscart-8bca8), protected by the
 * published Firestore security rules. The backend never invents
 * listings or users: an empty marketplace stays empty until real
 * students post.
 */
@Controller
public class PageController {

    public static final List<String> CATEGORIES = List.of(
            "Books & Academic", "Electronics", "Gadgets & Accessories",
            "Clothing & Fashion", "Furniture", "Stationery",
            "Sports Equipment", "Other Items");

    public static final List<String> UNIVERSITIES = List.of(
            "Southeast University", "University of Dhaka", "BUET",
            "North South University", "BRAC University", "AIUB",
            "Jahangirnagar University", "University of Chittagong",
            "Khulna University", "Rajshahi University");

    private String page(Model m, String name, String title) {
        m.addAttribute("page", name);
        m.addAttribute("title", title);
        m.addAttribute("categories", CATEGORIES);
        m.addAttribute("universities", UNIVERSITIES);
        return name;
    }

    @GetMapping("/") public String home(Model m) { return page(m, "index", "CampusCart — Your Campus. Your Marketplace."); }
    @GetMapping("/marketplace") public String marketplace(Model m) { return page(m, "marketplace", "Marketplace · CampusCart"); }
    @GetMapping("/product/{id}") public String product(@PathVariable String id, Model m) { m.addAttribute("id", id); return page(m, "product", "Listing · CampusCart"); }
    @GetMapping("/seller/{id}") public String seller(@PathVariable String id, Model m) { m.addAttribute("id", id); return page(m, "seller", "Seller · CampusCart"); }
    @GetMapping("/login") public String login(Model m) { return page(m, "login", "Log in · CampusCart"); }
    @GetMapping("/signup") public String signup(Model m) { return page(m, "signup", "Sign up · CampusCart"); }
    @GetMapping("/verify-email") public String verify(Model m) { return page(m, "verify", "Verify your email · CampusCart"); }
    @GetMapping("/forgot-password") public String forgot(Model m) { return page(m, "forgot", "Forgot password · CampusCart"); }
    @GetMapping("/dashboard") public String dashboard(Model m) { return page(m, "dashboard", "Dashboard · CampusCart"); }
    @GetMapping("/listings/new") public String newListing(Model m) { return page(m, "listing-form", "Create listing · CampusCart"); }
    @GetMapping("/listings/{id}/edit") public String editListing(@PathVariable String id, Model m) { m.addAttribute("id", id); return page(m, "listing-form", "Edit listing · CampusCart"); }
    @GetMapping("/my-listings") public String myListings(Model m) { return page(m, "my-listings", "My listings · CampusCart"); }
    @GetMapping("/wishlist") public String wishlist(Model m) { return page(m, "wishlist", "Wishlist · CampusCart"); }
    @GetMapping("/messages") public String messages(Model m) { return page(m, "messages", "Messages · CampusCart"); }
    @GetMapping("/messages/{cid}") public String chat(@PathVariable String cid, Model m) { m.addAttribute("id", cid); return page(m, "messages", "Messages · CampusCart"); }
    @GetMapping("/transactions") public String transactions(Model m) { return page(m, "transactions", "Transactions · CampusCart"); }
    @GetMapping("/notifications") public String notifications(Model m) { return page(m, "notifications", "Notifications · CampusCart"); }
    @GetMapping("/settings") public String settings(Model m) { return page(m, "settings", "Settings · CampusCart"); }
    @GetMapping("/admin") public String admin(Model m) { return page(m, "admin", "Admin · CampusCart"); }
}
