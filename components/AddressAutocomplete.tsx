"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

type SelectedPlace = {
  address: string;
  lat: number;
  lng: number;
  name: string;
  raw: google.maps.places.PlaceResult;
  nomenclature: string;
};

function extractNomenclature(
  components: google.maps.GeocoderAddressComponent[],
) {
  let street = "";
  let number = "";

  for (const c of components) {
    if (c.types.includes("route")) {
      street = c.long_name; // Ej: "Calle 40A"
    }
    if (c.types.includes("street_number")) {
      number = c.long_name; // Ej: "12-34"
    }
  }

  return [street, number].filter(Boolean).join(" ");
}

export default function AddressAutocomplete() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [place, setPlace] = useState<SelectedPlace | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.google?.maps?.places) return;
    if (!inputRef.current) return;

    const el = inputRef.current;

    // Token de sesión para optimizar costos
    let sessionToken = new google.maps.places.AutocompleteSessionToken();

    const autocomplete = new google.maps.places.Autocomplete(el, {
      // types: ["geocode"],
      componentRestrictions: { country: "co" },
      fields: [
        "formatted_address",
        "geometry",
        "address_components",
        "name",
        "place_id",
      ],
    });

    // biome-ignore lint/suspicious/noExplicitAny: <any>
    autocomplete.setOptions({ sessionToken: sessionToken } as any);

    const listener = autocomplete.addListener("place_changed", () => {
      const result = autocomplete.getPlace();

      if (!result.geometry || !result.geometry.location) {
        alert(`No se encontró la geometría para: ${result.name || el.value}`);
        return;
      }

      setPlace({
        address: result.formatted_address || result.name || "",
        lat: result.geometry.location.lat(),
        lng: result.geometry.location.lng(),
        name: result.name || "",
        nomenclature: extractNomenclature(result.address_components ?? []),
        raw: result,
      });

      // Reiniciar token
      sessionToken = new google.maps.places.AutocompleteSessionToken();
      // biome-ignore lint/suspicious/noExplicitAny: <any>
      autocomplete.setOptions({ sessionToken: sessionToken } as any);
    });

    return () => {
      google.maps.event.removeListener(listener);
    };
  }, []);

  useEffect(() => {
    if (!place) return;

    console.log("Selected place: ", place);
  }, [place]);

  return (
    <div className="flex flex-col gap-4 w-full max-w-lg">
      <Input
        ref={inputRef}
        placeholder="Escribe una dirección..."
        className="w-full"
        onChange={(e) => {
          if (!e.target.value) setPlace(null);
        }}
      />

      {place && (
        <Card className="mt-2">
          <CardContent className="p-4">
            <p>
              <strong>Dirección:</strong> {place.address}
            </p>
            <p>
              <strong>Lat:</strong> {place.lat}
            </p>
            <p>
              <strong>Lng:</strong> {place.lng}
            </p>
            <p>
              <strong>Nomenclatura:</strong> {place.nomenclature}
            </p>
            <p>
              <strong>Nombre:</strong> {place.name}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
