"use client";

import { Button } from "@/components/ui/button";
import { BackgroundCard } from "@/components/ui/card";
import React from "react";
import { ChevronRight } from "relume-icons";

export function Layout520() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-1">
      <div className="container">
        <div className="mb-12 md:mb-18 lg:mb-20">
          <div className="mx-auto max-w-lg text-center">
            <p className="mb-3 font-semibold md:mb-4">Why us</p>
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              Supply without the softness
            </h2>
            <p className="text-medium">
              We answer quotes in under two hours, guaranteed
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:gap-8 lg:grid-cols-3">
          <BackgroundCard className="relative p-6 md:p-8">
            <div className="absolute inset-0 z-0">
              <div className="absolute inset-0 bg-neutral-darkest/50" />
              <img
                src="https://d1p38huyj6upaa.cloudfront.net/background-5.jpg"
                className="size-full object-cover"
                alt="Relume placeholder background image"
              />
            </div>
            <div className="relative z-10">
              <div className="mb-5 md:mb-6">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/relume-icon-white.svg"
                  className="size-12"
                  alt="Relume logo"
                />
              </div>
              <h3 className="mb-3 text-h4 font-bold text-white md:mb-4">
                Response times that respect the shift schedule
              </h3>
              <p className="text-white">
                A dedicated engineer reviews your request, not a chatbot
              </p>
              <div className="mt-5 flex items-center md:mt-6">
                <Button
                  variant="link-alt"
                  size="link"
                  iconRight={<ChevronRight className="text-white" />}
                >
                  Talk
                </Button>
              </div>
            </div>
          </BackgroundCard>
          <BackgroundCard className="relative p-6 md:p-8">
            <div className="absolute inset-0 z-0">
              <div className="absolute inset-0 bg-neutral-darkest/50" />
              <img
                src="https://d1p38huyj6upaa.cloudfront.net/background-7.jpg"
                className="size-full object-cover"
                alt="Relume placeholder background image"
              />
            </div>
            <div className="relative z-10">
              <div className="mb-5 md:mb-6">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/relume-icon-white.svg"
                  className="size-12"
                  alt="Relume logo"
                />
              </div>
              <h3 className="mb-3 text-h4 font-bold text-white md:mb-4">
                Technical support from people who have turned wrenches
              </h3>
              <p className="text-white">
                Our team knows the difference between a grade 8 and a class 10.9
              </p>
              <div className="mt-5 flex items-center md:mt-6">
                <Button
                  variant="link-alt"
                  size="link"
                  iconRight={<ChevronRight className="text-white" />}
                >
                  Call
                </Button>
              </div>
            </div>
          </BackgroundCard>
          <BackgroundCard className="relative p-6 md:p-8">
            <div className="absolute inset-0 z-0">
              <div className="absolute inset-0 bg-neutral-darkest/50" />
              <img
                src="https://d1p38huyj6upaa.cloudfront.net/background-1.jpg"
                className="size-full object-cover"
                alt="Relume placeholder background image"
              />
            </div>
            <div className="relative z-10">
              <div className="mb-5 md:mb-6">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/relume-icon-white.svg"
                  className="size-12"
                  alt="Relume logo"
                />
              </div>
              <h3 className="mb-3 text-h4 font-bold text-white md:mb-4">
                A catalog deep enough to end the search
              </h3>
              <p className="text-white">
                Over 1,800 SKUs across fasteners, bearings, tools, and abrasives
              </p>
              <div className="mt-5 flex items-center md:mt-6">
                <Button
                  variant="link-alt"
                  size="link"
                  iconRight={<ChevronRight className="text-white" />}
                >
                  Browse
                </Button>
              </div>
            </div>
          </BackgroundCard>
        </div>
      </div>
    </section>
  );
}
