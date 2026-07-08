"use client";

import React from "react";

export function Header49() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-1">
      <div className="container">
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-5 md:grid-cols-2 lg:gap-x-20 lg:gap-y-16">
          <div>
            <h1 className="text-h1 font-bold">Product catalog</h1>
          </div>
          <div>
            <p className="text-medium">
              Narrow your search using the filters on the left. Select a
              category, brand, or specification to find exactly what the job
              demands.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
