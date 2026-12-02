package br.com.escalalouvor;

import br.com.escalalouvor.config.ProfileGuard;
import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class EscalaLouvorApplication {

    public static final String ZONE = "America/Sao_Paulo";

    public static void main(String[] args) {
        // Datas e horários dos cultos seguem sempre o fuso da igreja.
        TimeZone.setDefault(TimeZone.getTimeZone(ZONE));
        SpringApplication application = new SpringApplication(EscalaLouvorApplication.class);
        application.addListeners(new ProfileGuard());
        application.run(args);
    }
}
