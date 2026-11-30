package br.com.escalalouvor.config;

import br.com.escalalouvor.EscalaLouvorApplication;
import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ClockConfig {

    @Bean
    Clock clock() {
        return Clock.system(ZoneId.of(EscalaLouvorApplication.ZONE));
    }
}
