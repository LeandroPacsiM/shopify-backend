package com.tienda.plataforma.shared.security;

import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;

import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** Autorización de superficies a partir del rol vigente en el tenant del request (V12 + ADR-016). */
@Component
public class TenantRoleAuthorizationManager {

	private final TiendaUsuarioRepository tiendaUsuarios;

	public TenantRoleAuthorizationManager(TiendaUsuarioRepository tiendaUsuarios) {
		this.tiendaUsuarios = tiendaUsuarios;
	}

	/** El rol staff vive en tienda_usuarios, no en el JWT global. El OWNER lo puede todo. */
	public AuthorizationManager<RequestAuthorizationContext> staffDeTienda() {
		return (autenticacion, contexto) -> {
			if (escrituraTiendaBloqueada(autenticacion.get(), contexto)) {
				return new AuthorizationDecision(false);
			}
			Authentication actor = autenticacion.get();
			Long usuarioId = usuarioId(actor);
			Tienda tienda = TenantContext.actual();
			if (usuarioId == null || tienda == null || esAdmin(actor)) {
				return new AuthorizationDecision(false);
			}
			boolean autorizado = tiendaUsuarios.findByTiendaIdAndUsuarioId(tienda.getId(), usuarioId)
					.map(v -> TiendaUsuario.STORE_OWNER.equals(v.getRolTienda())
							|| TiendaUsuario.STAFF.equals(v.getRolTienda()))
					.orElse(false);
			return new AuthorizationDecision(autorizado);
		};
	}

	/** Acciones reservadas al STORE_OWNER, p. ej. transferir la propiedad. */
	public AuthorizationManager<RequestAuthorizationContext> ownerDeTienda() {
		return (autenticacion, contexto) -> {
			if (escrituraTiendaBloqueada(autenticacion.get(), contexto)) {
				return new AuthorizationDecision(false);
			}
			Authentication actor = autenticacion.get();
			Long usuarioId = usuarioId(actor);
			Tienda tienda = TenantContext.actual();
			if (usuarioId == null || tienda == null || esAdmin(actor)) {
				return new AuthorizationDecision(false);
			}
			boolean autorizado = tiendaUsuarios.findByTiendaIdAndUsuarioId(tienda.getId(), usuarioId)
					.map(v -> TiendaUsuario.STORE_OWNER.equals(v.getRolTienda()))
					.orElse(false);
			return new AuthorizationDecision(autorizado);
		};
	}

	/**
	 * CUSTOMER por claim firmado (objetivo B, ADR-016): solo acepta
	 * `ClientePrincipal` cuya tienda coincide con el tenant. Un JWT staff
	 * (principal `Long`) jamás autoriza aquí, y viceversa.
	 */
	public AuthorizationManager<RequestAuthorizationContext> clienteDeTienda() {
		return (autenticacion, contexto) -> {
			Authentication actor = autenticacion.get();
			if (actor == null) {
				return new AuthorizationDecision(false);
			}
			Tienda tienda = TenantContext.actual();
			boolean autorizado = tienda != null
					&& actor.getPrincipal() instanceof ClientePrincipal p
					&& p.tiendaId().equals(tienda.getId());
			return new AuthorizationDecision(autorizado);
		};
	}

	private Long usuarioId(Authentication actor) {
		if (actor == null || !actor.isAuthenticated()) {
			return null;
		}
		return actor.getPrincipal() instanceof Long id ? id : null;
	}

	/**
	 * Deny-list ADR-017: la sesión limitada pre-2FA (`MFA_PENDIENTE`) solo
	 * lee. Toda escritura bajo `/api/tienda/**` exige JWT completo.
	 * GET/HEAD/OPTIONS pasan (lectura, catálogo, preflight CORS). Las rutas
	 * fuera de `/api/tienda` no cambian (`/auth/tiendas`, enrolar TOTP y
	 * refresh/logout siguen abiertos a la limitada).
	 */
	private boolean escrituraTiendaBloqueada(Authentication actor,
			RequestAuthorizationContext contexto) {
		if (!tieneAutoridad(actor, JwtService.AUTORIDAD_MFA_PENDIENTE)) {
			return false;
		}
		String metodo = contexto.getRequest().getMethod();
		if ("GET".equalsIgnoreCase(metodo) || "HEAD".equalsIgnoreCase(metodo)
				|| "OPTIONS".equalsIgnoreCase(metodo)) {
			return false;
		}
		String ruta = contexto.getRequest().getRequestURI();
		return ruta.equals("/api/tienda") || ruta.startsWith("/api/tienda/");
	}

	private boolean esAdmin(Authentication actor) {
		return tieneAutoridad(actor, "ROLE_admin");
	}

	private boolean tieneAutoridad(Authentication actor, String autoridad) {
		return actor != null && actor.getAuthorities().stream()
				.anyMatch(a -> autoridad.equals(a.getAuthority()));
	}
}
