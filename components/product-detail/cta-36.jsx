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
              src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/engineering.svg"
            />
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Talk to engineering
            </h2>
            <p>
              Our engineers are ready to help you find the right part for your
              application. Response in under one hour.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 md:mt-8">
              <Button>Call</Button>
              <Button variant="secondary">Chat</Button>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center text-center">
            <img
              className="mb-5 size-12 text-scheme-text md:mb-6"
              src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/manufacturing.svg"
            />
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Certified supplier
            </h2>
            <p>
              ISO 9001 certified. Serving manufacturing teams with technical
              parts and support since 1982.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 md:mt-8">
              <Button>Certifications</Button>
              <Button variant="secondary">Partners</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
