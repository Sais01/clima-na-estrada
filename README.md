# Clima na Estrada 🚗🌦️

Previsão do tempo ao longo de trajetos rodoviários no Brasil: informe partida,
destino e horário de saída e veja sol, chuva ou nublado **a cada 50 km** da
viagem, no horário estimado de passagem por cada trecho.

- Autocomplete com os 5.571 municípios brasileiros (base local do IBGE)
- Mapa com a rota pintada pela condição do tempo de cada trecho e pinos com
  ícone, temperatura e chance de chuva
- Waypoints a cada 50 km com ETA, timeline expansível e gráfico
- Relatório descritivo com alertas (tempestade, chuva intensa, nevoeiro…)
- Tema claro/escuro, mobile-first

## Como funciona

Site estático, sem servidor e sem cadastro. O navegador de quem abre busca os
dados ao vivo:

- **Rota:** OSRM, Valhalla e BRouter (OpenStreetMap), em paralelo
- **Previsão:** Open-Meteo (reserva: MET Norway)
- **Localidades:** Nominatim / OpenStreetMap e base local
- **Mapa:** Leaflet + OpenStreetMap / CARTO

Se nenhum servidor de rota responder, o app mostra uma estimativa local
sinalizada em vez de travar.

## Publicação

Hospedado no GitHub Pages a partir deste repositório (branch `main`, raiz).
