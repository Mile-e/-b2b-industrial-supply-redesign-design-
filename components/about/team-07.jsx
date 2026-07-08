"use client";

import { Button } from "@/components/ui/button";
import React from "react";
import { DribbbleLogo, LinkedinLogo, XLogo } from "relume-icons";

export function Team7() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-1">
      <div className="container">
        <div className="mb-12 max-w-lg md:mb-18 lg:mb-20">
          <p className="mb-3 font-semibold md:mb-4">People</p>
          <h2 className="mb-5 text-h2 font-bold md:mb-6">The engineers</h2>
          <p className="text-medium">
            Specialists who know the difference between a standard part and a
            line shutdown.
          </p>
        </div>
        <div className="grid grid-cols-1 items-start justify-center gap-x-8 gap-y-12 md:grid-cols-3 md:gap-x-8 md:gap-y-16 lg:gap-x-12">
          <div className="flex flex-col items-start">
            <div className="mb-5 size-20 min-h-20 min-w-20 overflow-hidden rounded-full md:mb-6">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                alt="Relume placeholder image 1"
                className="size-full object-cover"
              />
            </div>
            <div className="mb-3 md:mb-4">
              <h5 className="text-large font-semibold">Marko Horvat</h5>
              <h6 className="text-medium">Founder</h6>
            </div>
            <p>
              Started on a shop floor. Still believes the right bearing solves
              more problems than a meeting ever will.
            </p>
            <div className="mt-5 flex gap-3.5 md:mt-6">
              <a href="#">
                <LinkedinLogo className="size-6 text-scheme-text" />
              </a>
              <a href="#">
                <XLogo className="size-6 p-0.5 text-scheme-text" />
              </a>
              <a href="#">
                <DribbbleLogo className="size-6 text-scheme-text" />
              </a>
            </div>
          </div>
          <div className="flex flex-col items-start">
            <div className="mb-5 size-20 min-h-20 min-w-20 overflow-hidden rounded-full md:mb-6">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                alt="Relume placeholder image 1"
                className="size-full object-cover"
              />
            </div>
            <div className="mb-3 md:mb-4">
              <h5 className="text-large font-semibold">Ana Kovač</h5>
              <h6 className="text-medium">Technical director</h6>
            </div>
            <p>
              Fifteen years in metallurgy and fastener engineering. She reads
              spec sheets so you do not have to.
            </p>
            <div className="mt-5 flex gap-3.5 md:mt-6">
              <a href="#">
                <LinkedinLogo className="size-6 text-scheme-text" />
              </a>
              <a href="#">
                <XLogo className="size-6 p-0.5 text-scheme-text" />
              </a>
              <a href="#">
                <DribbbleLogo className="size-6 text-scheme-text" />
              </a>
            </div>
          </div>
          <div className="flex flex-col items-start">
            <div className="mb-5 size-20 min-h-20 min-w-20 overflow-hidden rounded-full md:mb-6">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                alt="Relume placeholder image 1"
                className="size-full object-cover"
              />
            </div>
            <div className="mb-3 md:mb-4">
              <h5 className="text-large font-semibold">Ivan Novak</h5>
              <h6 className="text-medium">Head of procurement</h6>
            </div>
            <p>
              Built supply chains for automotive plants. He sources obscure
              parts like they are standard stock.
            </p>
            <div className="mt-5 flex gap-3.5 md:mt-6">
              <a href="#">
                <LinkedinLogo className="size-6 text-scheme-text" />
              </a>
              <a href="#">
                <XLogo className="size-6 p-0.5 text-scheme-text" />
              </a>
              <a href="#">
                <DribbbleLogo className="size-6 text-scheme-text" />
              </a>
            </div>
          </div>
          <div className="flex flex-col items-start">
            <div className="mb-5 size-20 min-h-20 min-w-20 overflow-hidden rounded-full md:mb-6">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                alt="Relume placeholder image 1"
                className="size-full object-cover"
              />
            </div>
            <div className="mb-3 md:mb-4">
              <h5 className="text-large font-semibold">Petra Babić</h5>
              <h6 className="text-medium">Lead applications engineer</h6>
            </div>
            <p>
              Welding specialist who has seen every joint failure. She will spec
              the right filler metal.
            </p>
            <div className="mt-5 flex gap-3.5 md:mt-6">
              <a href="#">
                <LinkedinLogo className="size-6 text-scheme-text" />
              </a>
              <a href="#">
                <XLogo className="size-6 p-0.5 text-scheme-text" />
              </a>
              <a href="#">
                <DribbbleLogo className="size-6 text-scheme-text" />
              </a>
            </div>
          </div>
          <div className="flex flex-col items-start">
            <div className="mb-5 size-20 min-h-20 min-w-20 overflow-hidden rounded-full md:mb-6">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                alt="Relume placeholder image 1"
                className="size-full object-cover"
              />
            </div>
            <div className="mb-3 md:mb-4">
              <h5 className="text-large font-semibold">Tomislav Đukić</h5>
              <h6 className="text-medium">Quality manager</h6>
            </div>
            <p>
              Former aerospace inspector. He treats every fastener order like a
              flight-critical component.
            </p>
            <div className="mt-5 flex gap-3.5 md:mt-6">
              <a href="#">
                <LinkedinLogo className="size-6 text-scheme-text" />
              </a>
              <a href="#">
                <XLogo className="size-6 p-0.5 text-scheme-text" />
              </a>
              <a href="#">
                <DribbbleLogo className="size-6 text-scheme-text" />
              </a>
            </div>
          </div>
          <div className="flex flex-col items-start">
            <div className="mb-5 size-20 min-h-20 min-w-20 overflow-hidden rounded-full md:mb-6">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                alt="Relume placeholder image 1"
                className="size-full object-cover"
              />
            </div>
            <div className="mb-3 md:mb-4">
              <h5 className="text-large font-semibold">Lucija Marić</h5>
              <h6 className="text-medium">Client solutions lead</h6>
            </div>
            <p>
              Responds to urgent RFQs before the coffee gets cold. Your downtime
              is her deadline.
            </p>
            <div className="mt-5 flex gap-3.5 md:mt-6">
              <a href="#">
                <LinkedinLogo className="size-6 text-scheme-text" />
              </a>
              <a href="#">
                <XLogo className="size-6 p-0.5 text-scheme-text" />
              </a>
              <a href="#">
                <DribbbleLogo className="size-6 text-scheme-text" />
              </a>
            </div>
          </div>
        </div>
        <div className="mt-14 w-full max-w-md md:mt-20 lg:mt-24">
          <h4 className="mb-3 text-h4 font-bold md:mb-4">Join us</h4>
          <p className="text-medium">
            We are looking for people who know their trade.
          </p>
          <div className="mt-6 md:mt-8">
            <Button title="Open positions" variant="secondary">
              Open positions
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
