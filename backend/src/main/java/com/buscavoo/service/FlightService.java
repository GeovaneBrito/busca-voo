package com.buscavoo.service;

import com.buscavoo.dto.AbsoluteBest;
import com.buscavoo.dto.FlightMatrixRequest;
import com.buscavoo.dto.FlightMatrixResponse;
import com.buscavoo.dto.MatrixCell;
import com.buscavoo.model.SearchRequestLog;
import com.buscavoo.repository.SearchRequestLogRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class FlightService {

    private final SearchRequestLogRepository logRepository;
    private final List<String> airlines = Arrays.asList("LATAM", "GOL", "AZUL", "TAP", "AMERICAN", "COPA", "DELTA");
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${tequila.api-key:}")
    private String tequilaApiKey;

    @Value("${tequila.api-url:https://tequila-api.kiwi.com/v2}")
    private String tequilaApiUrl;

    public FlightService(SearchRequestLogRepository logRepository) {
        this.logRepository = logRepository;
    }

    @Cacheable(value = "flightMatrix", key = "'matrix:' + #request.originCode + ':' + #request.destinationCode + ':' + #request.baseDepartureDate.toString() + ':' + #request.baseReturnDate.toString() + ':' + #request.daysRange")
    public FlightMatrixResponse getFlightMatrix(FlightMatrixRequest request) {
        long startTime = System.currentTimeMillis();

        LocalDate baseOut = request.getBaseDepartureDate();
        LocalDate baseIn = request.getBaseReturnDate();
        int range = request.getDaysRange() > 0 ? request.getDaysRange() : 3;

        List<LocalDate> departureDates = new ArrayList<>();
        for (int i = -range; i <= range; i++) {
            departureDates.add(baseOut.plusDays(i));
        }

        List<LocalDate> returnDates = new ArrayList<>();
        for (int i = -range; i <= range; i++) {
            returnDates.add(baseIn.plusDays(i));
        }

        // Tentar obter dados da API do Tequila
        List<MatrixCell> gridData = new ArrayList<>();
        List<MatrixCell> apiData = fetchFromTequila(
            request.getOriginCode(),
            request.getDestinationCode(),
            baseOut.minusDays(range),
            baseOut.plusDays(range),
            baseIn.minusDays(range),
            baseIn.plusDays(range)
        );

        Random rand = new Random(Objects.hash(request.getOriginCode(), request.getDestinationCode(), baseOut, baseIn));

        if (apiData != null && !apiData.isEmpty()) {
            // Agrupar e reter apenas a opção mais barata por par de datas
            Map<String, MatrixCell> cheapestByDate = new HashMap<>();
            for (MatrixCell cell : apiData) {
                // Verificar se a combinação de datas pertence ao grid pretendido
                if (departureDates.contains(cell.getDepartureDate()) && returnDates.contains(cell.getReturnDate())) {
                    String key = cell.getDepartureDate().toString() + "_" + cell.getReturnDate().toString();
                    if (!cheapestByDate.containsKey(key) || cell.getPrice() < cheapestByDate.get(key).getPrice()) {
                        cheapestByDate.put(key, cell);
                    }
                }
            }
            gridData.addAll(cheapestByDate.values());
        }

        // Fallback/Preenchimento para células ausentes
        MatrixCell absoluteCheapestCell = null;

        for (LocalDate dep : departureDates) {
            for (LocalDate ret : returnDates) {
                if (ret.isBefore(dep)) {
                    continue;
                }

                // Encontrar se já temos a célula retornada da API
                MatrixCell existing = gridData.stream()
                    .filter(c -> c.getDepartureDate().equals(dep) && c.getReturnDate().equals(ret))
                    .findFirst()
                    .orElse(null);

                if (existing == null) {
                    // Gerar preço simulado coerente
                    double basePrice = 450.0 + (request.getOriginCode().equals("CGH") && request.getDestinationCode().equals("SDU") ? 150.0 : 350.0);
                    double randomFactor = rand.nextDouble() * 300.0;
                    double price = Math.round((basePrice + randomFactor) * 100.0) / 100.0;

                    String outbound = airlines.get(rand.nextInt(airlines.size()));
                    String inbound = airlines.get(rand.nextInt(airlines.size()));

                    MatrixCell mockCell = new MatrixCell(dep, ret, price, "BRL", outbound, inbound);
                    gridData.add(mockCell);
                    existing = mockCell;
                }

                if (absoluteCheapestCell == null || existing.getPrice() < absoluteCheapestCell.getPrice()) {
                    absoluteCheapestCell = existing;
                }
            }
        }

        AbsoluteBest best = null;
        if (absoluteCheapestCell != null) {
            best = new AbsoluteBest(
                absoluteCheapestCell.getDepartureDate(),
                absoluteCheapestCell.getReturnDate(),
                absoluteCheapestCell.getPrice(),
                absoluteCheapestCell.getOutboundAirline(),
                absoluteCheapestCell.getInboundAirline()
            );
        }

        long endTime = System.currentTimeMillis();
        long executionTime = endTime - startTime;

        saveSearchLogAsync(request.getOriginCode(), request.getDestinationCode(), baseOut, baseIn, executionTime);

        return new FlightMatrixResponse(departureDates, returnDates, gridData, best);
    }

    private List<MatrixCell> fetchFromTequila(String origin, String dest, LocalDate minOut, LocalDate maxOut, LocalDate minIn, LocalDate maxIn) {
        if (tequilaApiKey == null || tequilaApiKey.trim().isEmpty() || tequilaApiKey.startsWith("${")) {
            System.out.println("Tequila API Key não configurada. Usando dados simulados (mock)...");
            return null;
        }

        try {
            String url = tequilaApiUrl + "/search";
            HttpHeaders headers = new HttpHeaders();
            headers.set("apikey", tequilaApiKey);
            HttpEntity<Void> entity = new HttpEntity<>(headers);

            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy");

            UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(url)
                .queryParam("fly_from", origin)
                .queryParam("fly_to", dest)
                .queryParam("date_from", minOut.format(formatter))
                .queryParam("date_to", maxOut.format(formatter))
                .queryParam("return_from", minIn.format(formatter))
                .queryParam("return_to", maxIn.format(formatter))
                .queryParam("curr", "BRL")
                .queryParam("vehicle_type", "aircraft");

            ResponseEntity<Map> response = restTemplate.exchange(builder.toUriString(), HttpMethod.GET, entity, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map<String, Object> body = response.getBody();
                List<Map<String, Object>> data = (List<Map<String, Object>>) body.get("data");
                if (data == null) {
                    return null;
                }

                List<MatrixCell> cells = new ArrayList<>();
                for (Map<String, Object> flight : data) {
                    try {
                        Number priceNum = (Number) flight.get("price");
                        double price = priceNum.doubleValue();

                        List<Map<String, Object>> route = (List<Map<String, Object>>) flight.get("route");
                        if (route == null || route.isEmpty()) {
                            continue;
                        }

                        // Parsear data de ida
                        String firstDepStr = (String) route.get(0).get("local_departure");
                        LocalDate depDate = LocalDate.parse(firstDepStr.substring(0, 10));

                        // Parsear data de volta
                        LocalDate retDate = null;
                        String outboundAirline = (String) route.get(0).get("airline");
                        String inboundAirline = outboundAirline;

                        for (Map<String, Object> segment : route) {
                            Number returnFlag = (Number) segment.get("return");
                            if (returnFlag != null && returnFlag.intValue() == 1) {
                                String retDepStr = (String) segment.get("local_departure");
                                retDate = LocalDate.parse(retDepStr.substring(0, 10));
                                inboundAirline = (String) segment.get("airline");
                                break;
                            }
                        }

                        if (retDate == null) {
                            for (Map<String, Object> segment : route) {
                                String from = (String) segment.get("flyFrom");
                                if (from != null && from.equals(dest)) {
                                    String retDepStr = (String) segment.get("local_departure");
                                    retDate = LocalDate.parse(retDepStr.substring(0, 10));
                                    inboundAirline = (String) segment.get("airline");
                                    break;
                                }
                            }
                        }

                        if (retDate == null) {
                            continue;
                        }

                        cells.add(new MatrixCell(depDate, retDate, price, "BRL", outboundAirline, inboundAirline));
                    } catch (Exception ex) {
                        // Ignorar registros individuais corrompidos
                    }
                }
                return cells;
            }
        } catch (Exception e) {
            System.err.println("Erro ao chamar a API do Tequila: " + e.getMessage() + ". Retornando dados Mock...");
        }
        return null;
    }

    @Async
    public void saveSearchLogAsync(String origin, String dest, LocalDate dep, LocalDate ret, long executionTime) {
        SearchRequestLog log = new SearchRequestLog(
            origin,
            dest,
            dep,
            ret,
            LocalDateTime.now(),
            executionTime
        );
        logRepository.save(log);
    }
}
