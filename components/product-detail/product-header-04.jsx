"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React, { Fragment } from "react";
import { Star, StarFull, StarHalf } from "relume-icons";

const StarRating = ({ rating }) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 !== 0;
  return (
    <div className="flex items-center gap-1">
      {[...Array(5)].map((_, i) => {
        const isFullStar = i < fullStars;
        const isHalfStar = hasHalfStar && i === fullStars;

        return (
          <div key={i}>
            {isFullStar ? (
              <StarFull className="text-scheme-text" />
            ) : isHalfStar ? (
              <StarHalf className="text-scheme-text" />
            ) : (
              <Star className="text-scheme-text" />
            )}
          </div>
        );
      })}
    </div>
  );
};

export function ProductHeader4() {
  return (
    <header className="px-[5%] py-12 md:py-16 lg:py-20 scheme-1">
      <div className="container">
        <div className="grid grid-cols-1 gap-y-8 md:gap-y-10 lg:grid-cols-[1.25fr_1fr] lg:gap-x-20">
          <Fragment>
            <div className="block lg:hidden">
              <img
                src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                alt="Relume placeholder image 1"
                className="aspect-[5/6] size-full rounded-image object-cover"
              />
            </div>
            <div className="hidden lg:flex lg:flex-col lg:gap-y-4">
              <div className="block">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                  alt="Relume placeholder image 1"
                  className="aspect-[5/6] size-full rounded-image object-cover"
                />
              </div>
              <div className="block">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                  alt="Relume placeholder image 2"
                  className="aspect-[5/6] size-full rounded-image object-cover"
                />
              </div>
              <div className="block">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                  alt="Relume placeholder image 3"
                  className="aspect-[5/6] size-full rounded-image object-cover"
                />
              </div>
              <div className="block">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                  alt="Relume placeholder image 4"
                  className="aspect-[5/6] size-full rounded-image object-cover"
                />
              </div>
              <div className="block">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                  alt="Relume placeholder image 5"
                  className="aspect-[5/6] size-full rounded-image object-cover"
                />
              </div>
              <div className="block">
                <img
                  src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                  alt="Relume placeholder image 6"
                  className="aspect-[5/6] size-full rounded-image object-cover"
                />
              </div>
            </div>
          </Fragment>
          <div>
            <div className="lg:sticky lg:top-32">
              <Breadcrumb className="mb-6 flex flex-wrap items-center text-sm">
                <BreadcrumbList>
                  <Fragment>
                    <BreadcrumbItem>
                      <BreadcrumbLink href="#">Shop all</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </Fragment>
                  <Fragment>
                    <BreadcrumbItem>
                      <BreadcrumbLink href="#">Bearings</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </Fragment>
                  <Fragment>
                    <BreadcrumbItem>
                      <BreadcrumbLink href="#">Deep groove</BreadcrumbLink>
                    </BreadcrumbItem>
                  </Fragment>
                </BreadcrumbList>
              </Breadcrumb>
              <div>
                <h1 className="mb-5 text-h3 font-bold md:mb-6">Deep groove</h1>
                <div className="mb-5 flex flex-col flex-wrap sm:flex-row sm:items-center md:mb-6">
                  <h5 className="text-h5 font-bold">Quote</h5>
                  <div className="mx-4 hidden w-px self-stretch bg-scheme-border sm:block" />
                  <div className="flex flex-wrap items-center gap-3">
                    <StarRating rating={3.5} />
                    <p className="text-small">SKU 6205-2RS-C3 • In stock</p>
                  </div>
                </div>
                <p className="mb-5 md:mb-6">
                  Single row deep groove ball bearing with double sealed
                  shields. Suitable for high speed applications in electric
                  motors and pumps.
                </p>
                <form className="mb-8">
                  <div className="grid grid-cols-1 gap-6">
                    <div className="flex flex-col">
                      <Label className="mb-2">Seal</Label>
                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="first-choice">
                            Option One
                          </SelectItem>
                          <SelectItem value="second-choice">
                            Option Two
                          </SelectItem>
                          <SelectItem value="third-choice">
                            Option Three
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col">
                      <Label className="mb-2">Seal</Label>
                      <div className="flex flex-wrap gap-4">
                        <Button
                          className="px-4 py-2"
                          asChild={true}
                          title="2RS sealed"
                          url="#"
                        >
                          <a href="#" className="">
                            2RS sealed
                          </a>
                        </Button>
                        <Button
                          className="px-4 py-2"
                          asChild={true}
                          title="Open type"
                          url="#"
                          variant="secondary"
                        >
                          <a href="#" className="">
                            Open type
                          </a>
                        </Button>
                        <Button
                          className="px-4 py-2"
                          asChild={true}
                          title="ZZ shielded"
                          url="#"
                          variant="secondary"
                          disabled={true}
                        >
                          <a
                            href="#"
                            className="pointer-events-none opacity-25"
                          >
                            ZZ shielded
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="mt-8">
                    <div className="grid grid-cols-[1fr_4rem] gap-x-4">
                      <Button title="Request a quote">Request a quote</Button>
                      <div className="flex flex-col">
                        <Input type="number" placeholder="1" />
                      </div>
                    </div>
                    <div className="my-4">
                      <Button
                        title="Send inquiry"
                        variant="secondary"
                        className="w-full"
                      >
                        Send inquiry
                      </Button>
                    </div>
                    <p className="text-center text-tiny">Lead time 2 days</p>
                  </div>
                </form>
                <Tabs defaultValue="tab-details">
                  <TabsList className="mb-5 flex-wrap items-center gap-6 md:mb-6">
                    <TabsTrigger
                      value="tab-details"
                      className="rounded-none border-0 border-b-[1.5px] bg-transparent px-0 py-2 data-[state=active]:border-scheme-text data-[state=active]:bg-transparent data-[state=inactive]:border-transparent"
                    >
                      Specs
                    </TabsTrigger>
                    <TabsTrigger
                      value="tab-shipping"
                      className="rounded-none border-0 border-b-[1.5px] bg-transparent px-0 py-2 data-[state=active]:border-scheme-text data-[state=active]:bg-transparent data-[state=inactive]:border-transparent"
                    >
                      Datasheets
                    </TabsTrigger>
                    <TabsTrigger
                      value="tab-returns"
                      className="rounded-none border-0 border-b-[1.5px] bg-transparent px-0 py-2 data-[state=active]:border-scheme-text data-[state=active]:bg-transparent data-[state=inactive]:border-transparent"
                    >
                      Shipping
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent
                    value="tab-details"
                    className="data-[state=active]:animate-tabs"
                  >
                    <p>
                      Standard shipping within 48 hours for stocked items.
                      Express delivery available. International orders ship from
                      our European warehouse.
                    </p>
                  </TabsContent>
                  <TabsContent
                    value="tab-shipping"
                    className="data-[state=active]:animate-tabs"
                  >
                    <p>
                      Standard shipping within 48 hours for stocked items.
                      Express delivery available. International orders ship from
                      our European warehouse.
                    </p>
                  </TabsContent>
                  <TabsContent
                    value="tab-returns"
                    className="data-[state=active]:animate-tabs"
                  >
                    <p>
                      Standard shipping within 48 hours for stocked items.
                      Express delivery available. International orders ship from
                      our European warehouse.
                    </p>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
