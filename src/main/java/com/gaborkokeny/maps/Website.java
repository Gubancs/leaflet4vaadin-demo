package com.gaborkokeny.maps;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/** Serve the landing page without registering an MVC handler at the Flow bootstrap URL. */
@Component
public final class Website extends OncePerRequestFilter {
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().equals(request.getContextPath() + "/")
                || !("GET".equals(request.getMethod()) || "HEAD".equals(request.getMethod()))
                || request.getParameter("v-r") != null;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var page = new ClassPathResource("marketing/index.html");
        if (!page.exists()) {
            response.sendRedirect(request.getContextPath() + "/playground");
            return;
        }
        response.setContentType("text/html;charset=UTF-8");
        response.setHeader("Cache-Control", "no-cache");
        if ("GET".equals(request.getMethod())) {
            try (var stream = page.getInputStream()) {
                stream.transferTo(response.getOutputStream());
            }
        }
    }
}
