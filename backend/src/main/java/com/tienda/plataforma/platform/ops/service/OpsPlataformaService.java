package com.tienda.plataforma.platform.ops.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.platform.facturacion.entity.Suscripcion;
import com.tienda.plataforma.platform.facturacion.repository.SuscripcionRepository;
import com.tienda.plataforma.platform.planes.entity.Plan;
import com.tienda.plataforma.platform.planes.repository.PlanRepository;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

@Service
public class OpsPlataformaService {

	private final TiendaRepository tiendas;
	private final TiendaUsuarioRepository vinculos;
	private final UsuarioRepository usuarios;
	private final SuscripcionRepository suscripciones;
	private final PlanRepository planes;

	public OpsPlataformaService(TiendaRepository tiendas, TiendaUsuarioRepository vinculos,
			UsuarioRepository usuarios, SuscripcionRepository suscripciones, PlanRepository planes) {
		this.tiendas = tiendas;
		this.vinculos = vinculos;
		this.usuarios = usuarios;
		this.suscripciones = suscripciones;
		this.planes = planes;
	}

	private Usuario storeownerDe(Long tiendaId) {
		return vinculos.findByTiendaId(tiendaId).stream()
				.filter(v -> TiendaUsuario.STORE_OWNER.equals(v.getRolTienda()))
				.map(v -> usuarios.findById(v.getUsuario().getId()).orElse(null))
				.filter(u -> u != null).findFirst().orElse(null);
	}

	private Suscripcion suscripcionDe(Long tiendaId) {
		return suscripciones.findByTiendaId(tiendaId).orElse(null);
	}

	private Plan planDe(String codigo) {
		if (codigo == null) return null;
		return planes.findAll().stream().filter(p -> codigo.equals(p.getCodigo())).findFirst().orElse(null);
	}

	@Transactional(readOnly = true)
	public List<StoreownerRow> listarStoreowners(String plan, String estado, String q) {
		List<Tienda> todas = tiendas.findAll(Sort.by(Sort.Direction.DESC, "id"));
		return todas.stream().map(t -> {
			Usuario u = storeownerDe(t.getId());
			Suscripcion s = suscripcionDe(t.getId());
			String tier = s == null ? "plus" : s.getPlanTier();
			String estadoSus = s == null ? "pendiente" : s.getEstado();
			BigDecimal mrr = mrrDe(tier, s);
			if (plan != null && !plan.isBlank() && !plan.equalsIgnoreCase(tier)) return null;
			if (estado != null && !estado.isBlank() && !estado.equalsIgnoreCase(estadoSus)) return null;
			if (q != null && !q.isBlank()) {
				String ql = q.toLowerCase();
				boolean match = (t.getNombre() != null && t.getNombre().toLowerCase().contains(ql))
						|| (t.getSlug() != null && t.getSlug().toLowerCase().contains(ql))
						|| (u != null && u.getNombre() != null && u.getNombre().toLowerCase().contains(ql))
						|| (u != null && u.getEmail() != null && u.getEmail().toLowerCase().contains(ql));
				if (!match) return null;
			}
			return new StoreownerRow(t.getId(), t.getNombre(), t.getSlug(),
					u == null ? "" : u.getNombre(), u == null ? "" : (u.getApellido() == null ? "" : u.getApellido()),
					u == null ? "" : u.getEmail(), tier, estadoSus,
					t.getCreadoEn() == null ? null : t.getCreadoEn(), mrr);
		}).filter(r -> r != null).collect(Collectors.toList());
	}

	// Note: filtering returning null inside map breaks Page total; acceptable for v1.

	private BigDecimal mrrDe(String tier, Suscripcion s) {
		Plan p = planDe(tier);
		if (p == null) return BigDecimal.ZERO;
		boolean anual = s != null && Suscripcion.ANUAL.equals(s.getPlan());
		BigDecimal precio = anual ? p.getPrecioAnual() : p.getPrecioMensual();
		if (anual) precio = precio.divide(BigDecimal.valueOf(12), 2, java.math.RoundingMode.HALF_UP);
		return precio;
	}

	@Transactional(readOnly = true)
	public FichaStoreowner ficha(Long tiendaId) {
		Tienda t = tiendas.findById(tiendaId).orElseThrow(() -> new com.tienda.plataforma.shared.exception.NoEncontradoException("tienda"));
		Usuario u = storeownerDe(tiendaId);
		Suscripcion s = suscripcionDe(tiendaId);
		String tier = s == null ? "plus" : s.getPlanTier();
		String estado = s == null ? "pendiente" : s.getEstado();
		BigDecimal mrr = mrrDe(tier, s);
		Instant prox = s == null ? null : s.getPeriodoFin();
		return new FichaStoreowner(t.getId(), t.getNombre(), t.getSlug(), t.getActiva(),
				u == null ? null : u.getId(), u == null ? "" : u.getNombre(),
				u == null ? "" : (u.getApellido() == null ? "" : u.getApellido()),
				u == null ? "" : u.getEmail(), tier, estado, t.getCreadoEn(), mrr, prox,
				s == null ? null : s.getStripeCustomerId());
	}

	@Transactional(readOnly = true)
	public DashboardKpis dashboard() {
		List<Tienda> todas = tiendas.findAll();
		long storeowners = todas.stream().map(Tienda::getId).map(this::storeownerDe).filter(u -> u != null).count();
		long tiendasActivas = todas.stream().filter(t -> Boolean.TRUE.equals(t.getActiva())).count();
		BigDecimal mrr = BigDecimal.ZERO;
		long nuevas30 = 0;
		Instant hace30 = Instant.now().minusSeconds(30L * 24 * 3600);
		for (Tienda t : todas) {
			Suscripcion s = suscripcionDe(t.getId());
			if (s != null && Suscripcion.ACTIVA.equals(s.getEstado())) {
				mrr = mrr.add(mrrDe(s.getPlanTier(), s));
			}
			if (t.getCreadoEn() != null && t.getCreadoEn().isAfter(hace30)) nuevas30++;
		}
		return new DashboardKpis(storeowners, tiendasActivas, mrr, nuevas30);
	}

	@Transactional(readOnly = true)
	public List<Plan> listarPlanes() {
		return planes.findAllByOrderByOrdenAscIdAsc();
	}

	@Transactional
	public Plan actualizarPlan(Long id, PlanUpdate upd) {
		Plan p = planes.findById(id).orElseThrow(() -> new com.tienda.plataforma.shared.exception.NoEncontradoException("plan"));
		if (upd.nombre != null) p.setNombre(upd.nombre);
		if (upd.precioMensual != null) p.setPrecioMensual(upd.precioMensual);
		if (upd.precioAnual != null) p.setPrecioAnual(upd.precioAnual);
		if (upd.limiteProductos != null) p.setLimiteProductos(upd.limiteProductos);
		if (upd.limiteStaff != null) p.setLimiteStaff(upd.limiteStaff);
		if (upd.almacenamientoGb != null) p.setAlmacenamientoGb(upd.almacenamientoGb);
		if (upd.features != null) p.setFeatures(upd.features);
		if (upd.activo != null) p.setActivo(upd.activo);
		return planes.save(p);
	}

	public record StoreownerRow(Long tiendaId, String tiendaNombre, String slug, String storeownerNombre,
			String storeownerApellido, String storeownerEmail, String planTier, String estadoSuscripcion,
			Instant fechaAlta, BigDecimal mrr) {
	}

	public record FichaStoreowner(Long tiendaId, String tiendaNombre, String slug, Boolean activa,
			Long storeownerUsuarioId, String storeownerNombre, String storeownerApellido, String storeownerEmail,
			String planTier, String estadoSuscripcion, Instant fechaAlta, BigDecimal mrr,
			Instant proximaRenovacion, String stripeCustomerId) {
	}

	public record DashboardKpis(long storeownersActivos, long tiendasActivas, BigDecimal mrr, long nuevasSuscripciones30d) {
	}

	public record PlanUpdate(String nombre, BigDecimal precioMensual, BigDecimal precioAnual,
			Integer limiteProductos, Integer limiteStaff, Integer almacenamientoGb, String features, Boolean activo) {
	}
}