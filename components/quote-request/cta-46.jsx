"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import React from "react";

export function Cta46() {
  return (
    <section className="px-[5%] py-16 md:py-24 lg:py-28 scheme-2">
      <div className="container">
        <Card className="grid grid-cols-1 items-start gap-6 p-8 md:items-center md:justify-between md:gap-x-12 md:gap-y-8 lg:grid-cols-[1fr_max-content] lg:gap-x-20 lg:p-12">
          <div className="md:mr-12 lg:mr-0">
            <div className="w-full max-w-lg">
              <h3 className="mb-3 text-h3 font-bold md:mb-4">
                Your request, line by line
              </h3>
              <p className="text-medium">
                Add items by SKU or from a product page. Simple.
              </p>
            </div>
          </div>
          <div className="w-full max-w-sm">
            <form className="mb-4 grid w-full max-w-sm grid-cols-1 gap-y-3 sm:grid-cols-[1fr_max-content] sm:gap-4">
              <Input id="email" type="email" placeholder="Company email" />
              <Button
                title="Pošaljite upit"
                size="sm"
                className="items-center justify-center px-6 py-3"
              >
                Pošaljite upit
              </Button>
            </form>
            <p className="text-tiny">
              By submitting you agree to our terms and conditions and privacy
              policy.
            </p>
          </div>
        </Card>
      </div>
    </section>
  );
}
