"use client";

import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import clsx from "clsx";
import React, { useEffect, useState } from "react";

const useCarousel = () => {
  const [api, setApi] = useState();
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (!api) return;
    setCurrent(api.selectedScrollSnap() + 1);
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1);
    });
  }, [api]);
  const handleDotClick = (index) => () => {
    if (api) {
      api.scrollTo(index);
    }
  };
  const dotClassName = (index) => {
    return clsx("mx-[3px] size-2 rounded-full", {
      "bg-scheme-text": current === index + 1,
      "bg-scheme-text/20": current !== index + 1,
    });
  };
  return { api, setApi, handleDotClick, dotClassName };
};

export function Product6() {
  const carouselState = useCarousel();
  return (
    <section className="overflow-hidden px-[5%] py-16 md:py-24 lg:py-28 scheme-1">
      <div className="container">
        <div className="mb-12 grid grid-cols-1 items-end gap-12 md:mb-18 md:grid-cols-[1fr_max-content] lg:mb-20 lg:gap-20">
          <div className="max-w-lg">
            <p className="mb-3 font-semibold md:mb-4">Related</p>
            <h1 className="mb-3 text-h2 font-bold md:mb-4">Parts</h1>
            <p className="text-medium">
              Engineers often pair this with the following components and
              alternatives
            </p>
          </div>
          <div className="hidden md:flex">
            <Button variant="secondary" title="View all">
              View all
            </Button>
          </div>
        </div>
        <Carousel
          setApi={carouselState.setApi}
          opts={{ loop: true, align: "start" }}
        >
          <div className="relative pb-24">
            <CarouselContent className="ml-0">
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Hex bolt</p>
                    <p className="text-small">M12-1.75x40</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Lock washer</p>
                    <p className="text-small">M12</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Deep groove bearing</p>
                    <p className="text-small">6205-2RS</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Carbide insert</p>
                    <p className="text-small">CNMG 432</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Hex nut</p>
                    <p className="text-small">M12-1.75</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Tapered roller</p>
                    <p className="text-small">30205</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Flap disc</p>
                    <p className="text-small">Zirconia 60 grit</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
              <CarouselItem className="basis-[95%] pr-6 pl-0 sm:basis-4/5 md:basis-1/2 md:pr-8 lg:basis-1/4">
                <div className="mb-3 block aspect-[5/6] md:mb-4">
                  <img
                    src="https://d22po4pjz3o32e.cloudfront.net/placeholder-image.svg"
                    alt="Relume placeholder image"
                    className="size-full rounded-image object-cover"
                  />
                </div>
                <div className="flex justify-between text-medium">
                  <div className="mr-4">
                    <p className="font-semibold">Welding rod</p>
                    <p className="text-small">E7018 3/32</p>
                  </div>
                  <p className="text-large font-semibold">Quote</p>
                </div>
                <Button
                  className="mt-3 w-full md:mt-4"
                  variant="secondary"
                  size="sm"
                  title="Request quote"
                >
                  Request quote
                </Button>
              </CarouselItem>
            </CarouselContent>
            <div className="absolute bottom-0 flex w-full items-end justify-between">
              <div className="flex h-7 pt-[10px]">
                <button
                  onClick={carouselState.handleDotClick(0)}
                  className={carouselState.dotClassName(0)}
                />
                <button
                  onClick={carouselState.handleDotClick(1)}
                  className={carouselState.dotClassName(1)}
                />
                <button
                  onClick={carouselState.handleDotClick(2)}
                  className={carouselState.dotClassName(2)}
                />
                <button
                  onClick={carouselState.handleDotClick(3)}
                  className={carouselState.dotClassName(3)}
                />
                <button
                  onClick={carouselState.handleDotClick(4)}
                  className={carouselState.dotClassName(4)}
                />
                <button
                  onClick={carouselState.handleDotClick(5)}
                  className={carouselState.dotClassName(5)}
                />
                <button
                  onClick={carouselState.handleDotClick(6)}
                  className={carouselState.dotClassName(6)}
                />
                <button
                  onClick={carouselState.handleDotClick(7)}
                  className={carouselState.dotClassName(7)}
                />
              </div>
              <div className="flex gap-2 md:gap-4">
                <CarouselPrevious className="static size-12 -translate-y-0" />
                <CarouselNext className="static size-12 -translate-y-0" />
              </div>
            </div>
          </div>
        </Carousel>
      </div>
    </section>
  );
}
