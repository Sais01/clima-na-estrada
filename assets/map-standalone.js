/* Mapa standalone (Leaflet + OpenStreetMap/Esri) para a hospedagem externa.
   Implementa a mesma interface que o index.html espera de MapHelpers:
   mountMap(el, {places, overlays, baseStyle, onSelectPlace, marker}, onUnavailable)
   -> { selectPlace(i), destroy() }  e  mapsDirectionsUrl(destino, {origin}). */
(function () {
  "use strict";

  function mapsDirectionsUrl(destination, options) {
    options = options || {};
    if (!destination || typeof destination.lat !== "number" || typeof destination.lng !== "number") return null;
    var url = "https://www.google.com/maps/dir/?api=1&destination=" +
      destination.lat + "," + destination.lng;
    if (options.origin && typeof options.origin.lat === "number") {
      url += "&origin=" + options.origin.lat + "," + options.origin.lng;
    }
    url += "&travelmode=" + (options.travelmode || "driving");
    return url;
  }

  function mountMap(el, options, onUnavailable) {
    if (!window.L) { if (onUnavailable) onUnavailable(); return null; }
    var places = options.places || [];
    var dark = options.baseStyle === "dark";

    var map = L.map(el, { scrollWheelZoom: false, attributionControl: true });
    if (dark) {
      // Esri World Dark Gray Canvas: gratuito, sem chave (a CARTO passou a
      // exigir API key e carimbava "API KEY REQUIRED" nos tiles).
      // Atenção: a ordem do Esri é {z}/{y}/{x}. A camada de referência,
      // transparente, traz os rótulos de cidades e rodovias por cima.
      var esriAttribution = 'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; ' +
        'Esri, HERE, Garmin, FAO, NOAA, USGS, ' +
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, ' +
        'and the GIS User Community';
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        attribution: esriAttribution, maxZoom: 16 }).addTo(map);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}", {
        attribution: esriAttribution, maxZoom: 16 }).addTo(map);
    } else {
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19 }).addTo(map);
    }
    // No celular, arrastar o mapa não deve travar a rolagem da página:
    // um toque ativa a interação, sair da área desativa.
    map.dragging.disable();
    el.addEventListener("click", function () { map.dragging.enable(); map.scrollWheelZoom.enable(); });
    el.addEventListener("mouseleave", function () { map.scrollWheelZoom.disable(); });

    var bounds = [];

    // Rota: overlays trazem GeoJSON (LineString por trecho, cor em properties.color)
    (options.overlays || []).forEach(function (overlay) {
      var dashed = (overlay.layers || []).some(function (layer) {
        return layer.paint && layer.paint["line-dasharray"];
      });
      var features = overlay.data && overlay.data.type === "FeatureCollection"
        ? overlay.data.features
        : [overlay.data];
      // Contorno branco por baixo, depois os trechos coloridos
      features.forEach(function (f) {
        if (!f || !f.geometry || f.geometry.type !== "LineString") return;
        var latlngs = f.geometry.coordinates.map(function (c) { return [c[1], c[0]]; });
        latlngs.forEach(function (p) { bounds.push(p); });
        L.polyline(latlngs, {
          color: "#ffffff", weight: 8.5, opacity: dashed ? 0.55 : 0.9,
          lineJoin: "round", lineCap: "round", interactive: false
        }).addTo(map);
      });
      features.forEach(function (f) {
        if (!f || !f.geometry || f.geometry.type !== "LineString") return;
        var latlngs = f.geometry.coordinates.map(function (c) { return [c[1], c[0]]; });
        L.polyline(latlngs, {
          color: (f.properties && f.properties.color) || "#0b6e99",
          weight: 5, opacity: 1, lineJoin: "round", lineCap: "round",
          dashArray: dashed ? "1.8 8" : null, interactive: false
        }).addTo(map);
      });
    });

    // Pinos de clima a cada 50 km
    var markers = [];
    var selected = null;
    function iconFor(i, isSelected) {
      var html = options.marker
        ? options.marker(places[i], i, isSelected)
        : '<div class="wp-pin">' + (i + 1) + "</div>";
      return L.divIcon({
        className: "wp-pin-wrap", html: html,
        iconSize: null, iconAnchor: [30, 15]
      });
    }
    places.forEach(function (place, i) {
      if (typeof place.lat !== "number" || typeof place.lng !== "number") return;
      bounds.push([place.lat, place.lng]);
      var marker = L.marker([place.lat, place.lng], {
        icon: iconFor(i, false), title: place.label || "", keyboard: false
      }).addTo(map);
      marker.on("click", function () {
        selectPlace(selected === i ? null : i);
        if (options.onSelectPlace) options.onSelectPlace(i);
      });
      markers[i] = marker;
    });

    function selectPlace(i) {
      selected = (typeof i === "number") ? i : null;
      markers.forEach(function (marker, idx) {
        if (marker) marker.setIcon(iconFor(idx, idx === selected));
      });
      if (selected !== null && places[selected]) {
        map.panTo([places[selected].lat, places[selected].lng], { animate: true });
      }
    }

    if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36] });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 9);
    } else {
      map.setView([-14.2, -51.9], 4); // Brasil
    }
    setTimeout(function () { map.invalidateSize(); }, 60);

    return {
      selectPlace: selectPlace,
      destroy: function () { try { map.remove(); } catch (e) {} }
    };
  }

  window.MapHelpers = { mountMap: mountMap, mapsDirectionsUrl: mapsDirectionsUrl };
})();
