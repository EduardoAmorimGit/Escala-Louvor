package br.com.escalalouvor;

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
        SpringApplication.run(EscalaLouvorApplication.class, args);
    }
}
