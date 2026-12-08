package com.tienda.plataforma.shared.security;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.Header;
import org.springframework.security.web.header.writers.DelegatingRequestMatcherHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/** Stateless: auth/webhooks y storefront público; roles por superficie + tenant para las rutas privadas. */
@Configuration
public class SecurityConfig {

	private final JwtFilter jwtFilter;
	private final ClienteJwtFilter clienteJwtFilter;
	private final TenantFilter tenantFilter;
	private final TenantRoleAuthorizationManager rolesTienda;
	private final List<String> origenes;

	public SecurityConfig(JwtFilter jwtFilter, ClienteJwtFilter clienteJwtFilter,
			TenantFilter tenantFilter, TenantRoleAuthorizationManager rolesTienda,
			@Value("${app.cors.origenes:}") String origenes) {
		this.jwtFilter = jwtFilter;
		this.clienteJwtFilter = clienteJwtFilter;
		this.tenantFilter = tenantFilter;
		this.rolesTienda = rolesTienda;
		this.origenes = Arrays.stream(origenes.split(",")).map(String::trim)
				.filter(s -> !s.isEmpty()).toList();
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	/**
	 * RNF-SEG-02: CORS restringido a los orígenes configurados (el SPA),
	 * con credenciales para la cookie de refresh. Sin orígenes = API cerrada
	 * al navegador (solo server-to-server y Postman).
	 */
	@Bean
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOrigins(origenes);
		config.setAllowedMethods(List.of("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"));
		config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Tienda-Slug", "Idempotency-Key",
				"X-Carrito-Token", "Stripe-Signature", "User-Agent", "X-Forwarded-For"));
		config.setAllowCredentials(true);
		config.setMaxAge(3600L);
		UrlBasedCorsConfigurationSource fuente = new UrlBasedCorsConfigurationSource();
		fuente.registerCorsConfiguration("/api/**", config);
		fuente.registerCorsConfiguration("/auth/**", config);
		return fuente;
	}

	@Bean
	SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		http.csrf(AbstractHttpConfigurer::disable)
				.cors(Customizer.withDefaults())
				.exceptionHandling(e -> e
						.accessDeniedHandler((request, response, ex) -> denegar(request, response))
						.authenticationEntryPoint((request, response, ex) -> denegar(request, response)))
				.headers(h -> h
						.cacheControl(c -> c.disable())
						// El editor de temas previsualiza la vitrina en un iframe
						// del mismo origen: se permite SAMEORIGIN y se sigue
						// bloqueando el embebido de terceros (clickjacking).
						.frameOptions(f -> f.sameOrigin())
						.addHeaderWriter(new DelegatingRequestMatcherHeaderWriter(
								new OrRequestMatcher(
										PathPatternRequestMatcher.withDefaults().matcher("/api/checkout/**"),
										PathPatternRequestMatcher.withDefaults().matcher("/api/tienda/**")),
								new StaticHeadersWriter(List.of(
										new Header("Cache-Control", "no-store"),
										new Header("X-Robots-Tag", "noindex, nofollow"))))))
				.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers("/auth/invitaciones", "/auth/invitaciones/**").authenticated()
						.requestMatchers("/auth/tiendas").authenticated()
						// Clave publicable del pago del plan (mismo nivel que las pk de Elements).
						.requestMatchers(HttpMethod.GET, "/api/config/facturacion").permitAll()
						.requestMatchers("/auth/**", "/swagger-ui/**", "/v3/api-docs/**", "/api/webhooks/**").permitAll()
						// WebSocket nativo en /ws: el handshake no lleva JWT; la
						// autenticación ocurre en el frame STOMP CONNECT (WsAuthInterceptor).
						.requestMatchers("/ws", "/ws/**").permitAll()
.requestMatchers(HttpMethod.GET, "/api/tiendas").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/storefront/*/productos",
								"/api/storefront/*/productos/**", "/api/storefront/*/imagenes/**",
								"/api/storefront/*/tema/imagenes/**",
								"/api/storefront/*/colecciones",
								"/api/storefront/*/colecciones/**", "/api/storefront/*/etiquetas",
								"/api/storefront/*/envios", "/api/storefront/*/tienda").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/storefront/*/pagos/config").permitAll()
						.requestMatchers("/api/storefront/*/carrito", "/api/storefront/*/carrito/**").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/storefront/*/visita").permitAll()
						.requestMatchers("/api/ops/**").hasAuthority("ROLE_admin")
						.requestMatchers("/api/tienda/tienda/propietario", "/api/tienda/invitaciones",
								"/api/tienda/invitaciones/**").access(rolesTienda.ownerDeTienda())
						.requestMatchers(org.springframework.http.HttpMethod.PATCH, "/api/tienda/tienda")
							.access(rolesTienda.ownerDeTienda())
						.requestMatchers(org.springframework.http.HttpMethod.PATCH, "/api/tienda/tienda/tema")
							.access(rolesTienda.ownerDeTienda())
						.requestMatchers("/api/tienda/usuarios", "/api/tienda/usuarios/**",
								"/api/tienda/pasarelas", "/api/tienda/pasarelas/**",
								"/api/tienda/envios", "/api/tienda/envios/**", "/api/tienda/facturacion", "/api/tienda/facturacion/**")
							.access(rolesTienda.ownerDeTienda())
						.requestMatchers("/api/tienda/**").access(rolesTienda.staffDeTienda())
						.requestMatchers("/api/checkout/**",
								"/api/storefront/*/cuenta", "/api/storefront/*/cuenta/**",
						"/api/storefront/*/chat", "/api/storefront/*/chat/**")
							.access(rolesTienda.clienteDeTienda())
						.requestMatchers("/api/storefront/**").denyAll()
						// Estrategia A: el SPA vive en este mismo contenedor. Sus rutas y
						// estáticos (GET /**) son públicos: todo lo de /api, /auth y /ws
						// ya casó con una regla anterior, así que esto no abre el API.
						.requestMatchers(HttpMethod.GET, "/**").permitAll()
						.anyRequest().authenticated())
				.addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
				.addFilterBefore(clienteJwtFilter, JwtFilter.class)
				.addFilterAfter(tenantFilter, JwtFilter.class);
		return http.build();
	}

	/**
	 * RNF-SEG-05: `/api/ops` no revela su existencia (falso 404); el resto
	 * conserva el 403 por defecto de Spring Security.
	 */
	private void denegar(jakarta.servlet.http.HttpServletRequest request,
			jakarta.servlet.http.HttpServletResponse response) throws java.io.IOException {
		String uri = request.getRequestURI();
		String contexto = request.getContextPath();
		String ruta = contexto == null || contexto.isEmpty() ? uri : uri.substring(contexto.length());
		if (ruta.equals("/api/ops") || ruta.startsWith("/api/ops/")) {
			response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_NOT_FOUND);
			response.setContentType("application/json");
			response.getWriter().write("{\"codigo\":404,\"mensaje\":\"no encontrado\"}");
			return;
		}
		response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_FORBIDDEN);
	}
}
