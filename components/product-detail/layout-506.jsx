"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React from "react";
import { ChevronRight } from "relume-icons";

export function Layout506() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-2">
      <div className="container">
        <div className="mx-auto mb-12 w-full max-w-lg text-center md:mb-18 lg:mb-20">
          <p className="mb-3 font-semibold md:mb-4">Specifications</p>
          <h1 className="mb-5 text-h2 font-bold md:mb-6">
            Technical data and dimensions
          </h1>
          <p className="text-medium">
            Critical specifications for engineers and procurement. All
            measurements verified against ISO standards.
          </p>
        </div>
        <Card>
          <Tabs
            defaultValue="tab-1"
            orientation="vertical"
            className="relative grid auto-cols-fr grid-cols-1 md:grid-cols-[1.5fr_1fr]"
          >
            <TabsContent
              value="tab-1"
              className="data-[state=active]:animate-tabs"
            >
              <div className="flex h-full flex-col justify-center p-6 md:p-8 lg:p-16">
                <div>
                  <div className="mb-5 md:mb-6">
                    <img
                      className="size-12 text-scheme-text"
                      src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/border_outer.svg"
                    />
                  </div>
                  <h2 className="mb-5 text-h3 font-bold md:mb-6">
                    Bore diameter and outer dimensions
                  </h2>
                  <p>
                    Bore 25mm, outer diameter 52mm, width 15mm. Chamfer radius
                    1mm on both sides.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
                  <Button title="More" variant="secondary">
                    More
                  </Button>
                  <Button
                    title="CAD"
                    variant="link"
                    size="link"
                    iconRight={<ChevronRight className="text-scheme-text" />}
                  >
                    CAD
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent
              value="tab-2"
              className="data-[state=active]:animate-tabs"
            >
              <div className="flex h-full flex-col justify-center p-6 md:p-8 lg:p-16">
                <div>
                  <div className="mb-5 md:mb-6">
                    <img
                      className="size-12 text-scheme-text"
                      src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/stat_0.svg"
                    />
                  </div>
                  <h2 className="mb-5 text-h3 font-bold md:mb-6">
                    Dynamic and static load capacities
                  </h2>
                  <p>
                    Dynamic load rating Cr 14.0 kN. Static load rating C0r 7.65
                    kN. Fatigue load limit Pu 0.325 kN.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
                  <Button title="More" variant="secondary">
                    More
                  </Button>
                  <Button
                    title="Calc"
                    variant="link"
                    size="link"
                    iconRight={<ChevronRight className="text-scheme-text" />}
                  >
                    Calc
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent
              value="tab-3"
              className="data-[state=active]:animate-tabs"
            >
              <div className="flex h-full flex-col justify-center p-6 md:p-8 lg:p-16">
                <div>
                  <div className="mb-5 md:mb-6">
                    <img
                      className="size-12 text-scheme-text"
                      src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/car_gear.svg"
                    />
                  </div>
                  <h2 className="mb-5 text-h3 font-bold md:mb-6">
                    Ring and cage material composition
                  </h2>
                  <p>
                    Rings and balls are chrome steel GCr15 through-hardened to
                    60-64 HRC. Cage is stamped steel. Seals are nitrile rubber.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
                  <Button title="More" variant="secondary">
                    More
                  </Button>
                  <Button
                    title="Cert"
                    variant="link"
                    size="link"
                    iconRight={<ChevronRight className="text-scheme-text" />}
                  >
                    Cert
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent
              value="tab-4"
              className="data-[state=active]:animate-tabs"
            >
              <div className="flex h-full flex-col justify-center p-6 md:p-8 lg:p-16">
                <div>
                  <div className="mb-5 md:mb-6">
                    <img
                      className="size-12 text-scheme-text"
                      src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/linear_scale.svg"
                    />
                  </div>
                  <h2 className="mb-5 text-h3 font-bold md:mb-6">
                    Dimensional and running accuracy standards
                  </h2>
                  <p>
                    P0 tolerance class. Bore tolerance +0/-10 µm. Outer diameter
                    tolerance +0/-13 µm. Radial internal clearance CN.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
                  <Button title="More" variant="secondary">
                    More
                  </Button>
                  <Button
                    title="Chart"
                    variant="link"
                    size="link"
                    iconRight={<ChevronRight className="text-scheme-text" />}
                  >
                    Chart
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent
              value="tab-5"
              className="data-[state=active]:animate-tabs"
            >
              <div className="flex h-full flex-col justify-center p-6 md:p-8 lg:p-16">
                <div>
                  <div className="mb-5 md:mb-6">
                    <img
                      className="size-12 text-scheme-text"
                      src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/sensors.svg"
                    />
                  </div>
                  <h2 className="mb-5 text-h3 font-bold md:mb-6">
                    Industry standards and certifications
                  </h2>
                  <p>
                    Complies with ISO 15 boundary dimensions. Meets ABEC 1
                    tolerance standards. RoHS and REACH compliant.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
                  <Button title="More" variant="secondary">
                    More
                  </Button>
                  <Button
                    title="Docs"
                    variant="link"
                    size="link"
                    iconRight={<ChevronRight className="text-scheme-text" />}
                  >
                    Docs
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent
              value="tab-6"
              className="data-[state=active]:animate-tabs"
            >
              <div className="flex h-full flex-col justify-center p-6 md:p-8 lg:p-16">
                <div>
                  <div className="mb-5 md:mb-6">
                    <img
                      className="size-12 text-scheme-text"
                      src="https://cdn.jsdelivr.net/npm/@material-symbols/svg-500@latest/rounded/quick_reference.svg"
                    />
                  </div>
                  <h2 className="mb-5 text-h3 font-bold md:mb-6">
                    Cross-reference with other manufacturers
                  </h2>
                  <p>
                    Interchangeable with SKF 6205-2RSH, FAG 6205-2RSR, NSK
                    6205DDU. Verify dimensions before substitution.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
                  <Button title="More" variant="secondary">
                    More
                  </Button>
                  <Button
                    title="List"
                    variant="link"
                    size="link"
                    iconRight={<ChevronRight className="text-scheme-text" />}
                  >
                    List
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsList className="relative grid h-full auto-cols-fr grid-cols-1 border-t border-scheme-border group-data-[slot=card-flat]:border-0 data-[state=active]:bg-scheme-foreground md:border-t-0 md:border-l md:group-data-[slot=card-flat]:border-0">
              <TabsTrigger
                value="tab-1"
                className="items-start justify-start rounded-none border-0 border-b p-6 text-h5 font-bold group-data-[slot=card-flat]:border-0 last-of-type:border-0 data-[state=active]:bg-scheme-foreground data-[state=inactive]:border-scheme-border data-[state=inactive]:bg-scheme-background group-data-[slot=card-flat]:data-[state=inactive]:border-0 md:px-8"
              >
                Dimensions
              </TabsTrigger>
              <TabsTrigger
                value="tab-2"
                className="items-start justify-start rounded-none border-0 border-b p-6 text-h5 font-bold group-data-[slot=card-flat]:border-0 last-of-type:border-0 data-[state=active]:bg-scheme-foreground data-[state=inactive]:border-scheme-border data-[state=inactive]:bg-scheme-background group-data-[slot=card-flat]:data-[state=inactive]:border-0 md:px-8"
              >
                Load ratings
              </TabsTrigger>
              <TabsTrigger
                value="tab-3"
                className="items-start justify-start rounded-none border-0 border-b p-6 text-h5 font-bold group-data-[slot=card-flat]:border-0 last-of-type:border-0 data-[state=active]:bg-scheme-foreground data-[state=inactive]:border-scheme-border data-[state=inactive]:bg-scheme-background group-data-[slot=card-flat]:data-[state=inactive]:border-0 md:px-8"
              >
                Materials
              </TabsTrigger>
              <TabsTrigger
                value="tab-4"
                className="items-start justify-start rounded-none border-0 border-b p-6 text-h5 font-bold group-data-[slot=card-flat]:border-0 last-of-type:border-0 data-[state=active]:bg-scheme-foreground data-[state=inactive]:border-scheme-border data-[state=inactive]:bg-scheme-background group-data-[slot=card-flat]:data-[state=inactive]:border-0 md:px-8"
              >
                Tolerances
              </TabsTrigger>
              <TabsTrigger
                value="tab-5"
                className="items-start justify-start rounded-none border-0 border-b p-6 text-h5 font-bold group-data-[slot=card-flat]:border-0 last-of-type:border-0 data-[state=active]:bg-scheme-foreground data-[state=inactive]:border-scheme-border data-[state=inactive]:bg-scheme-background group-data-[slot=card-flat]:data-[state=inactive]:border-0 md:px-8"
              >
                Compliance
              </TabsTrigger>
              <TabsTrigger
                value="tab-6"
                className="items-start justify-start rounded-none border-0 border-b p-6 text-h5 font-bold group-data-[slot=card-flat]:border-0 last-of-type:border-0 data-[state=active]:bg-scheme-foreground data-[state=inactive]:border-scheme-border data-[state=inactive]:bg-scheme-background group-data-[slot=card-flat]:data-[state=inactive]:border-0 md:px-8"
              >
                Interchange
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </Card>
      </div>
    </section>
  );
}
