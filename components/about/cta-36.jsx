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
              src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/call.svg"
            />
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Start the conversation
            </h2>
            <p>
              Tell us what you need. A specialist will respond with a precise
              quote within the hour.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 md:mt-8">
              <Button>Inquire</Button>
              <Button variant="secondary">Call</Button>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center text-center">
            <img
              className="mb-5 size-12 text-scheme-text md:mb-6"
              src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/engineering.svg"
            />
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Talk to engineering
            </h2>
            <p>
              Skip the quote. Discuss your application directly with a technical
              specialist now.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 md:mt-8">
              <Button>Call</Button>
              <Button variant="secondary">Inquire</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
