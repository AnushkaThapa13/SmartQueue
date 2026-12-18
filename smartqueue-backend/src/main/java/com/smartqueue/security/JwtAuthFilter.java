package com.smartqueue.security;

import com.smartqueue.entity.User;
import com.smartqueue.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.security.SecurityException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null) {
            log.debug("JWT rejected for {} {}: missing Authorization header", request.getMethod(), request.getRequestURI());
            filterChain.doFilter(request, response);
            return;
        }
        if (authHeader.trim().length() < 8
                || !authHeader.trim().substring(0, 7).equalsIgnoreCase("Bearer ")) {
            log.warn("JWT rejected for {} {}: malformed Authorization header", request.getMethod(), request.getRequestURI());
            filterChain.doFilter(request, response);
            return;
        }

        String jwt = authHeader.trim().substring(7).trim();
        if (jwt.isEmpty() || jwt.equalsIgnoreCase("null") || jwt.equalsIgnoreCase("undefined")) {
            log.warn("JWT rejected for {} {}: empty bearer token", request.getMethod(), request.getRequestURI());
            filterChain.doFilter(request, response);
            return;
        }
        try {
            String email = jwtService.extractEmail(jwt);
            if (email == null || email.isBlank()) {
                log.warn("JWT rejected for {} {}: token subject/email is missing", request.getMethod(), request.getRequestURI());
                SecurityContextHolder.clearContext();
                filterChain.doFilter(request, response);
                return;
            }
            if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                User user = userRepository.findByEmail(email).orElse(null);
                if (user == null) {
                    log.warn("JWT rejected for {} {}: user not found for subject {}", request.getMethod(), request.getRequestURI(), email);
                } else if (!user.isActive()) {
                    log.warn("JWT rejected for {} {}: user {} is inactive", request.getMethod(), request.getRequestURI(), email);
                } else if (!jwtService.isTokenValid(jwt, user.getEmail())) {
                    log.warn("JWT rejected for {} {}: token subject/expiry mismatch for {}", request.getMethod(), request.getRequestURI(), email);
                } else if (user.getRole() == null) {
                    log.warn("JWT rejected for {} {}: user {} has no role/authorities", request.getMethod(), request.getRequestURI(), email);
                } else {
                    var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));
                    var authToken = new UsernamePasswordAuthenticationToken(user, null, authorities);
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                    log.debug("JWT accepted for {} {} as {} ({})", request.getMethod(), request.getRequestURI(), email, authorities);
                }
            }
        } catch (ExpiredJwtException ex) {
            SecurityContextHolder.clearContext();
            log.warn("JWT rejected for {} {}: expired token", request.getMethod(), request.getRequestURI());
        } catch (MalformedJwtException ex) {
            SecurityContextHolder.clearContext();
            log.warn("JWT rejected for {} {}: malformed token", request.getMethod(), request.getRequestURI());
        } catch (SecurityException ex) {
            SecurityContextHolder.clearContext();
            log.warn("JWT rejected for {} {}: invalid signature", request.getMethod(), request.getRequestURI());
        } catch (UnsupportedJwtException ex) {
            SecurityContextHolder.clearContext();
            log.warn("JWT rejected for {} {}: unsupported JWT", request.getMethod(), request.getRequestURI());
        } catch (Exception ex) {
            SecurityContextHolder.clearContext();
            log.warn("JWT rejected for {} {}: {} - {}", request.getMethod(), request.getRequestURI(), ex.getClass().getSimpleName(), ex.getMessage());
        }

        filterChain.doFilter(request, response);
    }
}
