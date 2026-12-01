package com.tienda.plataforma.shared.web;

import java.io.IOException;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/** Sirve el SPA del mismo contenedor (estrategia A): estáticos desde
 * `classpath:/static/` y cualquier ruta no-API cae a `index.html` para que
 * resuelva React Router. Los controladores (/api, /auth, /ws…) ganan siempre. */
@Configuration
public class SpaFallbackConfig implements WebMvcConfigurer {

	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {
		registry.addResourceHandler("/**")
				.addResourceLocations("classpath:/static/")
				.resourceChain(true)
				.addResolver(new PathResourceResolver() {
					@Override
					protected Resource getResource(String resourcePath, Resource location) throws IOException {
						Resource recurso = location.createRelative(resourcePath);
						if (recurso.exists() && recurso.isReadable()) {
							return recurso;
						}
						if (resourcePath.startsWith("api/")
								|| resourcePath.startsWith("auth/")
								|| resourcePath.startsWith("ws")
								|| resourcePath.startsWith("v3/")
								|| resourcePath.startsWith("swagger-ui")) {
							return null;
						}
						return location.createRelative("index.html");
					}
				});
	}
}
