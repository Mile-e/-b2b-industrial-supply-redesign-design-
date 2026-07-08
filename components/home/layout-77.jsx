"use client";

import { Button } from "@/components/ui/button";
import React from "react";
import { ChevronRight } from "relume-icons";

export function Layout77() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-2">
      <div className="container">
        <div className="grid grid-cols-1 items-start justify-between gap-5 md:grid-cols-2 md:gap-x-12 md:gap-y-8 lg:gap-x-20 lg:gap-y-16">
          <div>
            <div className="mb-5 md:mb-6">
              <img
                className="size-12 text-scheme-text"
                src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/orders.svg"
              />
            </div>
            <h2 className="text-h2 font-bold">
              Order by SKU for an instant quote
            </h2>
          </div>
          <div>
            <p className="text-medium">
              You know the part numbers. Enter them directly to build a quote in
              under sixty seconds. Our technical team reviews every request and
              responds with lead times and availability. No account needed to
              start.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
              <Button title="Add" variant="secondary">
                Add
              </Button>
              <Button
                title="Bulk"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                Bulk
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
