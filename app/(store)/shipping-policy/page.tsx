export default function ShippingPolicyPage() {
  return (
    <main className="bg-[#FFFDF7] py-12 sm:py-16">
      <div className="site-container max-w-4xl">
        <section className="rounded-[2rem] border border-[#D7E5D9] bg-white px-6 py-8 shadow-[0_24px_80px_rgba(15,23,42,0.06)] sm:px-10 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#2D6A4F]">
            Bhagi&apos;s Kitchen
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-[#132A13] sm:text-4xl">
            Shipping Policy
          </h1>
          <p className="mt-3 text-sm text-[#52796F]">Effective Date: 24-12-2025</p>
          <p className="mt-6 text-sm leading-7 text-[#2F3E34]">
            At Bhagi&apos;s Kitchen, every order is freshly prepared and
            dispatched with care. Please read this Shipping Policy carefully
            before placing an order, as it outlines important conditions
            regarding delivery, responsibility, and risk transfer.
          </p>

          <div className="mt-8 space-y-8 text-sm leading-7 text-[#2F3E34]">
            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Order Processing Time
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  All orders are processed within 1-2 business days from order
                  confirmation, excluding weekends and public holidays.
                </li>
                <li>
                  Orders placed on weekends or holidays will be processed on
                  the next business day.
                </li>
                <li>
                  Processing timelines are estimates only and not guaranteed,
                  and delays during peak seasons, promotions, or unforeseen
                  circumstances do not qualify for cancellations or refunds.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Shipping Methods and Delivery Times
              </h2>
              <p className="mt-3">
                We offer the following shipping options, subject to
                availability at checkout:
              </p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Standard Shipping</li>
                <li>Express Shipping</li>
                <li>Other shipping options, if applicable</li>
              </ul>
              <p className="mt-3">Estimated delivery timelines after dispatch:</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Standard Shipping: 5-7 business days</li>
                <li>Express Shipping: 2-3 business days</li>
              </ul>
              <p className="mt-3">
                Delivery timelines are approximate and may vary due to
                location, weather conditions, holidays, courier delays,
                regulatory restrictions, or other factors beyond our control.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Shipping Charges
              </h2>
              <p className="mt-3">
                Shipping charges are calculated at checkout based on delivery
                address, order weight and dimensions, and the selected shipping
                method.
              </p>
              <p className="mt-3">
                Free shipping is currently offered on orders above Rs. 899,
                which may change later to Rs. 1499, subject to serviceability
                and ongoing offers.
              </p>
              <p className="mt-3">
                If an order is partially cancelled, partially returned, or
                modified, shipping charges may be recalculated and deducted
                from any applicable refund.
              </p>
              <p className="mt-3">
                Bhagi&apos;s Kitchen reserves the right to revise shipping
                charges or free-shipping thresholds at any time.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                International Shipping
              </h2>
              <p className="mt-3">
                International shipping is available to select countries only.
              </p>
              <p className="mt-3">
                International shipping fees and estimated delivery timelines
                vary by destination and are displayed at checkout where
                applicable.
              </p>
              <p className="mt-3">Customers are solely responsible for:</p>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>Customs duties</li>
                <li>Import taxes</li>
                <li>Clearance charges</li>
                <li>Any fees imposed by destination country authorities</li>
              </ul>
              <p className="mt-3">
                Orders returned, delayed, abandoned, or destroyed due to
                customs rejection, non-payment of duties, incorrect
                documentation, or customer inaction are non-refundable.
              </p>
              <p className="mt-3">
                Bhagi&apos;s Kitchen is not responsible for customs-related
                delays or non-delivery.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Order Tracking
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>Once shipped, tracking details will be shared via email or SMS.</li>
                <li>
                  Please allow up to 24 hours for tracking updates to reflect
                  accurately.
                </li>
                <li>
                  Orders marked as &quot;Delivered&quot; by the courier,
                  supported by tracking data, delivery confirmation, GPS logs,
                  or delivery proof, will be treated as successfully delivered.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Shipping Restrictions
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>We do not ship to P.O. Boxes or APO/FPO addresses.</li>
                <li>
                  Certain products may also be restricted from delivery to
                  specific locations due to courier, regulatory, or logistical
                  limitations.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Shipping Issues
              </h2>
              <p className="mt-3">
                Any shipping-related issues such as delay, damage, or loss must
                be reported to{" "}
                <a
                  href="mailto:bhagiskitchen.helpdesk@gmail.com"
                  className="font-medium text-[#1B4332] underline underline-offset-4"
                >
                  bhagiskitchen.helpdesk@gmail.com
                </a>{" "}
                within 24 hours of delivery for damaged items, or 48 hours of
                the expected delivery date for lost shipments.
              </p>
              <p className="mt-3">
                Resolution is subject to investigation and approval by the
                courier partner. Bhagi&apos;s Kitchen is not liable for courier
                errors beyond its control.
              </p>
              <p className="mt-3">
                Cosmetic packaging dents or minor oil leakage that do not
                affect product safety or usability do not qualify as damage.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Incorrect Shipping Information
              </h2>
              <p className="mt-3">
                Customers are responsible for providing accurate and complete
                shipping details.
              </p>
              <p className="mt-3">
                If an order is delayed, returned, or undelivered due to
                incorrect or incomplete address information, additional
                reshipping charges will apply, and any refund, if approved, will
                be processed after deducting shipping and handling costs.
              </p>
              <p className="mt-3">
                Bhagi&apos;s Kitchen is not responsible for delivery failures
                caused by customer-provided errors.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
                Additional Important Notes
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>Orders refused at delivery are not eligible for refunds.</li>
                <li>
                  Reshipment of refused or returned orders, if approved, will
                  incur additional charges.
                </li>
                <li>
                  Delays caused by customer unavailability or failure to receive
                  delivery do not qualify for refunds, especially for
                  perishable goods.
                </li>
                <li>
                  Risk and responsibility transfer to the customer once the
                  order is handed over to the shipping carrier.
                </li>
                <li>
                  Delivery delays do not qualify for cancellations, refunds, or
                  compensation.
                </li>
              </ul>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}
