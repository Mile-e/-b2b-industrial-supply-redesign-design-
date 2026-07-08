"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import React from "react";
import { ChevronRight } from "relume-icons";

export function Layout401() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-3">
      <div className="container">
        <div className="mb-12 md:mb-18 lg:mb-20">
          <div className="mx-auto max-w-lg text-center">
            <p className="mb-3 font-semibold md:mb-4">Categories</p>
            <h1 className="mb-5 text-h2 font-bold md:mb-6">
              Engineered for the floor
            </h1>
            <p className="text-medium">
              Everything your line needs to keep moving without interruption
            </p>
          </div>
        </div>
        <div className="grid auto-cols-fr grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-4">
          <Card className="flex flex-col justify-center p-6">
            <div className="mb-3 md:mb-4">
              <img
                className="size-12 text-scheme-text"
                src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/bolt.svg"
              />
            </div>
            <h3 className="mb-2 text-h5 font-bold">Fasteners and fixings</h3>
            <p>Bolts, nuts, and washers in metric and imperial</p>
            <div className="mt-5 md:mt-6">
              <Button
                title="Browse"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                Browse
              </Button>
            </div>
          </Card>
          <Card className="flex flex-col justify-center p-6">
            <div className="mb-3 md:mb-4">
              <img
                className="size-12 text-scheme-text"
                src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/auto_transmission.svg"
              />
            </div>
            <h3 className="mb-2 text-h5 font-bold">
              Bearings and power transmission
            </h3>
            <p>Ball, roller, and mounted units from stock</p>
            <div className="mt-5 md:mt-6">
              <Button
                title="Browse"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                Browse
              </Button>
            </div>
          </Card>
          <Card className="flex flex-col justify-center p-6">
            <div className="mb-3 md:mb-4">
              <img
                className="size-12 text-scheme-text"
                src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/pan_tool.svg"
              />
            </div>
            <h3 className="mb-2 text-h5 font-bold">
              Cutting tools and abrasives
            </h3>
            <p>Grinding wheels, discs, and carbide tooling</p>
            <div className="mt-5 md:mt-6">
              <Button
                title="Browse"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                Browse
              </Button>
            </div>
          </Card>
          <Card className="flex flex-col justify-center p-6">
            <div className="mb-3 md:mb-4">
              <img
                className="size-12 text-scheme-text"
                src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/health_and_safety.svg"
              />
            </div>
            <h3 className="mb-2 text-h5 font-bold">
              Welding equipment and consumables
            </h3>
            <p>Machines, wire, and safety gear for the booth</p>
            <div className="mt-5 md:mt-6">
              <Button
                title="Browse"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                Browse
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
