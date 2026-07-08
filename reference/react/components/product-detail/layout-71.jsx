"use client";

import { Button } from "@/components/ui/button";
import React from "react";
import { ChevronRight } from "relume-icons";

export function Layout71() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-1">
      <div className="container">
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 md:gap-x-12 lg:gap-x-20">
          <div>
            <p className="mb-3 font-semibold md:mb-4">Bulk</p>
            <h2 className="text-h2 font-bold">
              Calculate volume orders and lead times
            </h2>
          </div>
          <div>
            <p className="mb-5 text-medium md:mb-6">
              Enter your required quantity to see packaging units and estimated
              delivery. Large orders ship from our main warehouse.
            </p>
            <ul className="my-4 list-disc pl-5">
              <li className="my-1 self-start pl-2">
                <p>Standard pack quantity is 10 units per box</p>
              </li>
              <li className="my-1 self-start pl-2">
                <p>Pallet quantity is 500 units for full truckload shipping</p>
              </li>
              <li className="my-1 self-start pl-2">
                <p>Volume orders over 1,000 units ship in 5 business days</p>
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
              <Button title="Calculate" variant="secondary">
                Calculate
              </Button>
              <Button
                title="Quote"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                Quote
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
