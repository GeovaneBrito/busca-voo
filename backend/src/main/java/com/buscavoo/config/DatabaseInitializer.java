package com.buscavoo.config;

import com.buscavoo.model.Airport;
import com.buscavoo.repository.AirportRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Arrays;

@Configuration
public class DatabaseInitializer {

    @Bean
    public CommandLineRunner initDatabase(AirportRepository airportRepository) {
        return args -> {
            java.util.List<Airport> list = Arrays.asList(
                new Airport("GRU", "Aeroporto Internacional de Guarulhos", "São Paulo", "Brasil"),
                new Airport("CGH", "Aeroporto de Congonhas", "São Paulo", "Brasil"),
                new Airport("GIG", "Aeroporto Internacional do Galeão", "Rio de Janeiro", "Brasil"),
                new Airport("SDU", "Aeroporto Santos Dumont", "Rio de Janeiro", "Brasil"),
                new Airport("BSB", "Aeroporto Internacional de Brasília", "Brasília", "Brasil"),
                new Airport("CNF", "Aeroporto Internacional de Confins", "Belo Horizonte", "Brasil"),
                new Airport("VCP", "Aeroporto Internacional de Viracopos", "Campinas", "Brasil"),
                new Airport("SSA", "Aeroporto Internacional de Salvador", "Salvador", "Brasil"),
                new Airport("POA", "Aeroporto Internacional Salgado Filho", "Porto Alegre", "Brasil"),
                new Airport("REC", "Aeroporto Internacional dos Guararapes", "Recife", "Brasil"),
                new Airport("FOR", "Aeroporto Internacional Pinto Martins", "Fortaleza", "Brasil"),
                new Airport("CGB", "Aeroporto Internacional Marechal Rondon", "Cuiabá", "Brasil"),
                new Airport("CWB", "Aeroporto Internacional Afonso Pena", "Curitiba", "Brasil"),
                new Airport("FLN", "Aeroporto Internacional Hercílio Luz", "Florianópolis", "Brasil"),
                new Airport("BEL", "Aeroporto Internacional de Belém", "Belém", "Brasil"),
                new Airport("MAO", "Aeroporto Internacional Eduardo Gomes", "Manaus", "Brasil"),
                new Airport("GYN", "Aeroporto de Goiânia", "Goiânia", "Brasil"),
                new Airport("NAT", "Aeroporto Internacional de Natal", "Natal", "Brasil"),
                new Airport("MCZ", "Aeroporto Internacional de Maceió", "Maceió", "Brasil")
            );

            for (Airport a : list) {
                if (airportRepository.searchAirports(a.getIataCode()).isEmpty()) {
                    airportRepository.save(a);
                }
            }
            System.out.println("--- Aeroportos nacionais cadastrados/atualizados com sucesso! ---");
        };
    }
}
