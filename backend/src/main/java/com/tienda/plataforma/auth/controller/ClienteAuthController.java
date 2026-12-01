package com.tienda.plataforma.auth.controller;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.auth.dto.ClienteTokensResponse;
import com.tienda.plataforma.auth.dto.LoginClienteRequest;
import com.tienda.plataforma.auth.dto.RegistroClienteRequest;
import com.tienda.plataforma.auth.service.ClienteAuthService;
import com.tienda.plataforma.auth.service.ClienteAuthService.SesionClienteEmitida;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/**
 * RF-AUTH-10 (Fase 3): CUSTOMER con registro normal (nombre/correo/
 * contrasena). Inerte (404) con `auth.customer.enabled=false`. Cookie
 * propia `refresh_customer` para no cruzarse con la de staff.
 */
@RestController
@RequestMapping("/auth/cliente")
@Tag(name = "Auth CUSTOMER", description = "Registro y login con contrasena (RF-AUTH-10, Fase 3)")
public class ClienteAuthController {

	private final ClienteAuthService authService;
	private final boolean cookieSecure;

	public ClienteAuthController(ClienteAuthService authService,
			@Value("${cookie.secure:false}") boolean cookieSecure) {
		this.authService = authService;
		this.cookieSecure = cookieSecure;
	}

	@PostMapping("/registro")
	@Operation(summary = "Crea la cuenta en el storefront y emite JWT + refresh")
	public ResponseEntity<ClienteTokensResponse> registro(@Valid @RequestBody RegistroClienteRequest req,
			HttpServletRequest request,
			@RequestHeader(value = "X-Forwarded-For", required = false) String xff,
			@RequestHeader(value = "User-Agent", required = false) String agente) {
		return conCookie(authService.registrar(req.tiendaSlug(), req.nombre(), req.email(),
				req.password(), ipDe(request, xff), agente));
	}

	@PostMapping("/login")
	@Operation(summary = "Login con email+contrasena; 401 generico sin enumerar")
	public ResponseEntity<ClienteTokensResponse> login(@Valid @RequestBody LoginClienteRequest req,
			HttpServletRequest request,
			@RequestHeader(value = "X-Forwarded-For", required = false) String xff,
			@RequestHeader(value = "User-Agent", required = false) String agente) {
		return conCookie(authService.login(req.tiendaSlug(), req.email(), req.password(),
				ipDe(request, xff), agente));
	}

	@PostMapping("/refresh")
	@Operation(summary = "Rota el refresh CUSTOMER (reuso revoca la familia)")
	public ResponseEntity<ClienteTokensResponse> refresh(
			@CookieValue(value = "refresh_customer", required = false) String refresh,
			HttpServletRequest request,
			@RequestHeader(value = "X-Forwarded-For", required = false) String xff,
			@RequestHeader(value = "User-Agent", required = false) String agente) {
		if (refresh == null) {
			throw new com.tienda.plataforma.shared.exception.NoAutorizadoException("sin refresh");
		}
		return conCookie(authService.refresh(refresh, ipDe(request, xff), agente));
	}

	@PostMapping("/logout")
	@Operation(summary = "Revoca el refresh CUSTOMER y expira su cookie")
	public ResponseEntity<Void> logout(
			@CookieValue(value = "refresh_customer", required = false) String refresh) {
		if (refresh != null) {
			authService.logout(refresh);
		}
		ResponseCookie expirada = ResponseCookie.from("refresh_customer", "")
				.httpOnly(true)
				.secure(cookieSecure)
				.path("/")
				.maxAge(Duration.ZERO)
				.sameSite("Lax")
				.build();
		return ResponseEntity.noContent()
				.header(HttpHeaders.SET_COOKIE, expirada.toString())
				.build();
	}

	private ResponseEntity<ClienteTokensResponse> conCookie(SesionClienteEmitida emitida) {
		ResponseCookie cookie = ResponseCookie.from("refresh_customer", emitida.refreshPlano())
				.httpOnly(true)
				.secure(cookieSecure)
				.path("/")
				.maxAge(Duration.ofDays(ClienteAuthService.REFRESH_DIAS))
				.sameSite("Lax")
				.build();
		return ResponseEntity.ok()
				.header(HttpHeaders.SET_COOKIE, cookie.toString())
				.body(new ClienteTokensResponse(emitida.access(), emitida.clienteId()));
	}

	static String ipDe(HttpServletRequest request, String xff) {
		if (xff != null && !xff.isBlank()) {
			return xff.split(",")[0].trim();
		}
		return request.getRemoteAddr();
	}
}
