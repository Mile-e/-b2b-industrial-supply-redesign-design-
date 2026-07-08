"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import React from "react";
import { ChevronRight } from "relume-icons";

export function Stats55() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-3">
      <div className="container">
        <div className="grid grid-cols-1 gap-y-12 lg:grid-cols-[0.5fr_1fr] lg:items-center lg:gap-x-20">
          <div>
            <p className="mb-3 font-semibold md:mb-4">Scale</p>
            <h2 className="mb-5 text-h2 font-bold md:mb-6">
              The numbers behind the parts we deliver
            </h2>
            <p className="text-medium">
              A single missing fastener can stop a production line. We built our
              inventory and expertise so that never happens on your watch.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 md:mt-8">
              <Button title="Inquire" variant="secondary">
                Inquire
              </Button>
              <Button
                title="Call"
                variant="link"
                size="link"
                iconRight={<ChevronRight className="text-scheme-text" />}
              >
                Call
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-8 py-2 md:grid-cols-2">
            <Card className="flex flex-col justify-center p-8 text-center">
              <p className="mb-2 text-[3.5rem] leading-[1.3] font-bold md:text-[4rem] lg:text-[5rem]">
                30+
              </p>
              <h3 className="text-h6 font-bold">Years in business</h3>
            </Card>
            <Card className="flex flex-col justify-center p-8 text-center">
              <p className="mb-2 text-[3.5rem] leading-[1.3] font-bold md:text-[4rem] lg:text-[5rem]">
                1,800+
              </p>
              <h3 className="text-h6 font-bold">SKUs in catalog</h3>
            </Card>
            <Card className="flex flex-col justify-center p-8 text-center">
              <p className="mb-2 text-[3.5rem] leading-[1.3] font-bold md:text-[4rem] lg:text-[5rem]">
                50,000+
              </p>
              <h3 className="text-h6 font-bold">Orders fulfilled annually</h3>
            </Card>
            <Card className="flex flex-col justify-center p-8 text-center">
              <p className="mb-2 text-[3.5rem] leading-[1.3] font-bold md:text-[4rem] lg:text-[5rem]">
                2,000+
              </p>
              <h3 className="text-h6 font-bold">Clients served</h3>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
