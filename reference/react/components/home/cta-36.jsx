"use client";

import { Button } from "@/components/ui/button";
import React from "react";

export function Cta36() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-2">
      <div className="container">
        <div className="grid auto-cols-fr grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:gap-x-16">
          <div className="flex flex-col items-center justify-center text-center">
            <img
              className="mb-5 size-12 text-scheme-text md:mb-6"
              src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/send.svg"
            />
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Start the conversation
            </h2>
            <p>
              Send us your part numbers or describe the application. We return a
              complete quote with lead times and availability.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 md:mt-8">
              <Button>Quote</Button>
              <Button variant="secondary">Engineer</Button>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center text-center">
            <img
              className="mb-5 size-12 text-scheme-text md:mb-6"
              src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/download.svg"
            />
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Download the catalog
            </h2>
            <p>
              Prefer to browse offline. Get the full line card with technical
              specs in a single PDF.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 md:mt-8">
              <Button>Download</Button>
              <Button variant="secondary">View</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
