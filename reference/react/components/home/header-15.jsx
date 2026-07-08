"use client";

import { Button } from "@/components/ui/button";
import React from "react";

export function Header15() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-1">
      <div className="container">
        <div className="mb-12 grid grid-cols-1 items-start gap-x-12 gap-y-5 md:mb-18 md:grid-cols-2 md:gap-y-8 lg:mb-20 lg:gap-x-20 lg:gap-y-16">
          <div>
            <h1 className="text-h1 font-bold">
              Industrial parts sourced fast, quoted without delay
            </h1>
          </div>
          <div>
            <p className="text-medium">
              Search by product name, SKU, or category. We supply fasteners,
              bearings, tools, welding equipment, and abrasives to manufacturers
              who cannot afford downtime.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 md:mt-8">
              <Button title="Quote">Quote</Button>
              <Button title="Catalog" variant="secondary">
                Catalog
              </Button>
            </div>
          </div>
        </div>
        <div>
          <img
            src="https://d1p38huyj6upaa.cloudfront.net/default-12.jpg"
            className="w-full rounded-image object-cover"
            alt="Relume placeholder image"
          />
        </div>
      </div>
    </section>
  );
}
