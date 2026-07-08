"use client";

import React from "react";

export function Testimonial3() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-1">
      <div className="container">
        <div className="mx-auto mb-12 w-full max-w-lg text-center md:mb-18 lg:mb-20">
          <h1 className="mb-5 text-h2 font-bold md:mb-6">Floor tested</h1>
          <p className="text-medium">
            Procurement managers speak plainly about what works on the line
          </p>
        </div>
        <div className="grid grid-cols-1 items-start gap-y-12 md:grid-cols-3 md:gap-x-8 lg:gap-x-12 lg:gap-y-16">
          <div className="flex h-full flex-col items-center justify-between text-center">
            <div className="mb-6 inline-block md:mb-8">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/webflow-logo.svg"
                alt="Webflow logo 1"
                className="max-h-14"
              />
            </div>
            <h5 className="text-h6 font-bold">
              "We cut our downtime by a third once we had a single source for
              fasteners and abrasives that actually answered the phone."
            </h5>
            <div className="mt-6 flex flex-col items-center justify-center md:mt-8">
              <div className="mx-auto mb-3 size-14 min-h-14 min-w-14 overflow-hidden rounded-full md:mb-4">
                <img
                  src="https://d1p38huyj6upaa.cloudfront.net/team-1.jpg"
                  alt="Testimonial avatar 1"
                  className="size-full object-cover"
                />
              </div>
              <p className="font-semibold">Markus Vogt</p>
              <p>Procurement, ThyssenKrupp Materials</p>
            </div>
          </div>
          <div className="flex h-full flex-col items-center justify-between text-center">
            <div className="mb-6 inline-block md:mb-8">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/webflow-logo.svg"
                alt="Webflow logo 2"
                className="max-h-14"
              />
            </div>
            <h5 className="text-h6 font-bold">
              "The technical support is the real difference. They caught a
              bearing spec error that would have cost us a full production day."
            </h5>
            <div className="mt-6 flex flex-col items-center justify-center md:mt-8">
              <div className="mx-auto mb-3 size-14 min-h-14 min-w-14 overflow-hidden rounded-full md:mb-4">
                <img
                  src="https://d1p38huyj6upaa.cloudfront.net/team-5.jpg"
                  alt="Testimonial avatar 2"
                  className="size-full object-cover"
                />
              </div>
              <p className="font-semibold">Elena Rossi</p>
              <p>Plant Manager, Brembo</p>
            </div>
          </div>
          <div className="flex h-full flex-col items-center justify-between text-center">
            <div className="mb-6 inline-block md:mb-8">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/webflow-logo.svg"
                alt="Webflow logo 3"
                className="max-h-14"
              />
            </div>
            <h5 className="text-h6 font-bold">
              "I send an SKU list at 4 PM and have a complete quote with lead
              times before the night shift starts. No other supplier matches
              that speed."
            </h5>
            <div className="mt-6 flex flex-col items-center justify-center md:mt-8">
              <div className="mx-auto mb-3 size-14 min-h-14 min-w-14 overflow-hidden rounded-full md:mb-4">
                <img
                  src="https://d1p38huyj6upaa.cloudfront.net/team-7.jpg"
                  alt="Testimonial avatar 3"
                  className="size-full object-cover"
                />
              </div>
              <p className="font-semibold">David Chen</p>
              <p>Buyer, Siemens Energy</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
