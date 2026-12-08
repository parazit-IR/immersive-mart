package com.immersivemart.common;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI immersiveMartOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("ImmersiveMart (Verdant Market) REST API")
                .version("1.0.0")
                .description("Production modular-monolith e-commerce API powering ImmersiveMart 3D supermarket."));
    }
}
