package com.campuscart.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Authentication and authorization are enforced by Firebase Auth and
 * the published Firestore security rules (owner/participant/verified/
 * admin checks live there, next to the data). Spring Boot only serves
 * page shells, static assets and the CartBuddy phrasing endpoint, so
 * every route is public at this layer; the client gates pages by
 * Firebase auth state and Firestore refuses unauthorized reads/writes.
 *
 * Server-side Firebase ID-token verification is NOT implemented: it
 * would need a service-account JSON on the host (kept local, never
 * committed). See README.
 */
@Configuration
public class SecurityConfig {
    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a.anyRequest().permitAll())
            .csrf(c -> c.disable())
            .formLogin(f -> f.disable())
            .httpBasic(b -> b.disable())
            .logout(l -> l.disable());
        return http.build();
    }
}
