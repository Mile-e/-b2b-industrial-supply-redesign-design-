"use client";

import { Button } from "@/components/ui/button";
import React from "react";
import { ChevronRight } from "relume-icons";

export function Layout192() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-3">
      <div className="container">
        <div className="grid grid-cols-1 gap-y-12 md:grid-cols-2 md:items-center md:gap-x-12 lg:gap-x-20">
          <div className="order-2 md:order-1">
            <img
              src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
              className="w-full rounded-image object-cover"
              alt="Relume placeholder image"
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className="mb-3 font-semibold md:mb-4">Downloads</p>
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Engineering documents and CAD files for this part
            </h2>
            <p className="text-medium">
              Everything an engineer needs to integrate this component. Files
              are verified and updated with the latest revision.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 md:mt-8">
              <Button title="View all" variant="secondary">
                View all
              </Button>
              <Button
                title="PDF"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                PDF
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
