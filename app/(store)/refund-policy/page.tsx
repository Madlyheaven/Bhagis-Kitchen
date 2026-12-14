import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PolicyHomeLink } from "@/components/legal/PolicyDocument";
import { kitchenTransportDamage, refusingDamagedDelivery } from "@/lib/delivery-damage-policy";

const supportEmail = "bhagiskitchen.helpdesk@gmail.com";
const supportNumber = "918978298392";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy | Bhagi's Kitchen",
  description:
    "Read Bhagi's Kitchen's cancellation, refund and support terms for fresh food and Shelf Collection orders.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <main className="bg-[#FFFDF7] py-12 sm:py-16">
      <div className="site-container max-w-4xl">
        <section className="rounded-[2rem] border border-[#D7E5D9] bg-white px-6 py-8 shadow-[0_24px_80px_rgba(15,23,42,0.06)] sm:px-10 sm:py-10">
          <PolicyHomeLink />
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#2D6A4F]">
            Bhagi&apos;s Kitchen
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-[#132A13] sm:text-4xl">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="mt-3 text-sm text-[#52796F]">
            Last updated: 14 December 2026
          </p>
          <p className="mt-6 text-sm leading-7 text-[#2F3E34]">
            This policy applies to both our Shelf Collection and Ready-to-Eat
            store. Because our products are handcrafted, perishable, and often
            prepared specifically for an order, cancellation and refund rules
            depend on the type of product and the stage of fulfilment.
          </p>

          <div className="mt-6 rounded-lg border border-[#F0D8A8] bg-[#FFF8E8] px-5 py-4 text-sm leading-6 text-[#65470E]">
            <strong>Important:</strong> Ready-to-Eat orders can enter preparation
            within minutes. Once an order is accepted and preparation,
            procurement, customization, or rider booking has started, it cannot
            be cancelled for a change of mind.
          </div>

          <div className="mt-8 space-y-9 text-sm leading-7 text-[#2F3E34]">
            <PolicySection number="1" title="Order Types Covered">
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#D7E5D9] bg-[#F7FBF8] p-4">
                  <p className="font-semibold text-[#132A13]">Shelf Collection</p>
                  <p className="mt-1">
                    Packaged sweets, chocolates, snacks, pickles, mixes, and
                    other products shipped through parcel or courier services.
                  </p>
                </div>
                <div className="rounded-lg border border-[#F3D8D9] bg-[#FFF7F7] p-4">
                  <p className="font-semibold text-[#9F1F2A]">Ready-to-Eat</p>
                  <p className="mt-1">
                    Freshly cooked dishes, kilogram orders, party or bulk
                    orders, and local orders delivered by a rapid-delivery rider
                    or collected through self pickup.
                  </p>
                </div>
              </div>
            </PolicySection>

            <PolicySection number="2" title="Check Your Order Before Confirming">
              <p className="mt-3">
                Customers must check the product, variant, quantity, preparation
                choice, delivery slot, delivery mode, address, map pin, phone
                number, and special instructions before payment or final
                confirmation. Accepted special instructions form part of the
                order only when we confirm that they can be accommodated.
              </p>
              <p className="mt-3">
                A payment attempt or automated order message does not by itself
                guarantee acceptance. If we cannot accept a paid order, the
                amount collected by us for that order will be refunded in full.
              </p>
            </PolicySection>

            <PolicySection number="3" title="Cancellation Rules">
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Shelf Collection:</strong> request cancellation within
                  2 hours of placing the order and before processing, packing,
                  personalization, or dispatch begins, whichever occurs first.
                </li>
                <li>
                  <strong>Ready-to-Eat:</strong> contact us immediately.
                  Cancellation is possible only if we have not accepted the
                  order and have not started ingredient allocation, preparation,
                  cooking, packing, or rider booking.
                </li>
                <li>
                  <strong>Kilogram, customized, party, and bulk orders:</strong>{" "}
                  these are non-cancellable once confirmed because ingredients
                  and production capacity are reserved specifically for the
                  customer.
                </li>
                <li>
                  Orders cannot be cancelled after dispatch or because of a
                  change of mind, duplicate ordering by the customer, taste
                  preference, or failure to review the order details.
                </li>
                <li>
                  Bhagi&apos;s Kitchen may cancel the whole order or only an affected
                  item if raw meat, ingredients, packaging material, or another
                  required input is unavailable, unsuitable, or unsafe, or if
                  fulfilment becomes impracticable. We will not substitute a
                  paid item without the customer&apos;s consent. We will refund the
                  amount collected for the unfulfilled item or order, including
                  the corresponding delivery fee where applicable.
                </li>
              </ul>
            </PolicySection>

            <PolicySection
              number="4"
              title="Local Delivery, Self Pickup, Rapido, Uber, and Other Riders"
            >
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  Delivery times are estimates affected by food preparation,
                  traffic, weather, rider availability, access restrictions, and
                  other conditions outside reasonable control.
                </li>
                <li>
                  The customer must provide an accurate address and map pin,
                  keep the registered phone reachable, and be available to
                  receive the order. Any correction or destination change may
                  attract an additional rider charge and may not be possible
                  after dispatch.
                </li>
                <li>
                  If delivery fails because the customer is unavailable,
                  unreachable, provides an incorrect location, refuses an
                  undamaged order for a change of mind, or asks the rider to
                  wait or travel to a different destination, the food amount
                  is non-refundable. Re-delivery, waiting, cancellation, or
                  return charges are payable by the customer.
                </li>
                <li>
                  Self-pickup orders are considered fulfilled when handed over
                  at the agreed pickup point. Delayed pickup does not qualify
                  for a refund based only on reduced temperature, texture, or
                  freshness caused by the delay.
                </li>
                <li>
                  When a customer independently books or authorizes a rider, the
                  order is treated as handed over to the customer once the
                  sealed package is given to that rider. The damaged-delivery
                  refusal process below applies at your doorstep. Other
                  transport delays, mishandling, loss, or rider charges after
                  handover must be taken up with the provider. We will still
                  review a verified defect that existed before handover.
                </li>
                <li>
                  When we arrange the rider, report verified loss, unsafe
                  transit damage, or material delay promptly. Short delays do
                  not automatically qualify for compensation, but delivery
                  materially later than the confirmed schedule will be reviewed
                  in accordance with applicable law, unless caused by the
                  customer or force majeure.
                </li>
              </ul>
              <p className="mt-3 text-xs text-[#52796F]">
                Rapido and Uber are independent third-party transport providers.
                Their names are used only to describe the selected delivery
                method and do not imply an affiliation with Bhagi&apos;s Kitchen.
              </p>
            </PolicySection>

            <PolicySection number="5" title="When a Refund or Replacement May Apply">
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>{kitchenTransportDamage}</li>
                <li>{refusingDamagedDelivery}</li>
              </ul>
              <p className="mt-3">
                If you notice damage after accepting a parcel, report it within
                the window below so we can review it. After verification, an
                appropriate remedy may also be offered when:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>A paid item is missing or the wrong item was supplied.</li>
                <li>
                  The product is materially different from the confirmed order
                  or its advertised characteristics.
                </li>
                <li>
                  The product is spoiled, contaminated, unsafe, or damaged in a
                  way that compromises its seal or food safety at delivery or
                  handover.
                </li>
                <li>
                  A verified preparation instruction expressly accepted by us
                  was not followed.
                </li>
                <li>
                  Delivery is materially later than the confirmed schedule for
                  reasons attributable to us or a delivery arranged by us,
                  subject to applicable law and force-majeure exceptions.
                </li>
              </ul>
            </PolicySection>

            <PolicySection number="6" title="Issue Reporting Windows and Evidence">
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Ready-to-Eat:</strong> report visible quality, damage,
                  missing-item, or wrong-item concerns within 2 hours of
                  delivery or pickup.
                </li>
                <li>
                  <strong>Shelf Collection:</strong> report visible damage,
                  leakage, missing-item, wrong-item, or quality concerns within
                  24 hours of delivery.
                </li>
                <li>
                  Send the order number, item name, and a clear description.
                  Where you can safely do so, include unedited photos or video
                  of the item, packaging, seal, label, and issue. If you refused
                  delivery, tell us what you saw at handover.
                </li>
                <li>
                  If you accepted the parcel, keep the product and packaging
                  until we complete the review or tell you they may be discarded.
                  Do not consume food that you believe is unsafe.
                </li>
                <li>
                  We may request additional photographs, a live video check,
                  weight verification, or return of an unopened Shelf Collection
                  item where reasonably necessary to investigate the claim.
                </li>
              </ul>
              <p className="mt-3">
                These reporting windows help us investigate perishable-food
                issues reliably. They do not limit any consumer right that
                cannot lawfully be excluded.
              </p>
            </PolicySection>

            <PolicySection number="7" title="What Does Not Qualify">
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  Change of mind, personal taste, spice tolerance, aroma,
                  texture preference, or unmet instructions that we did not
                  expressly accept.
                </li>
                <li>
                  Reasonable variation in colour, shape, oil separation,
                  sweetness, spice, texture, or appearance inherent to handmade
                  food prepared in small batches.
                </li>
                <li>
                  Normal temperature reduction during local delivery, especially
                  for longer distances disclosed before ordering, or loss of
                  quality caused by delayed pickup or delayed consumption.
                </li>
                <li>
                  Damage caused after delivery by improper storage, reheating,
                  refrigeration, handling, contamination, or failure to follow
                  provided instructions.
                </li>
                <li>
                  Cosmetic dents or outer-packaging marks that do not affect the
                  product seal, quantity, quality, or safety.
                </li>
                <li>
                  A substantially consumed product without evidence of a defect
                  present at delivery. Tasting a reasonable portion to discover
                  a quality issue will not by itself invalidate a genuine claim.
                </li>
                <li>
                  Free gifts, complimentary items, or substitutions accepted by
                  the customer, except where the item is unsafe.
                </li>
              </ul>
            </PolicySection>

            <PolicySection number="8" title="Returns, Remedies, and Refund Timing">
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  Food products are not accepted as general returns because
                  they cannot be safely resold. Do not send any product back
                  unless we provide return instructions.
                </li>
                <li>
                  Depending on the verified issue, the remedy may be replacement
                  of the affected item, correction of a missing item, store
                  credit accepted by the customer, partial refund for the
                  affected portion, or a full refund where appropriate.
                </li>
                <li>
                  Delivery and handling charges are refundable when required by
                  law or when the entire order fails because of a verified error
                  attributable to us. They are not refundable for
                  customer-caused failed delivery or change of mind.
                </li>
                <li>
                  A delivery fee paid directly in cash to a third-party rider
                  was not collected by Bhagi&apos;s Kitchen and cannot be
                  refunded by us. Claims about that fee must be raised with the
                  relevant provider.
                </li>
                <li>
                  Refunds caused by our cancellation for unavailability are
                  initiated to the original payment method within 24 to 48 hours.
                  Other approved refunds are initiated within 7 business days.
                  The bank, card network, UPI provider, or payment gateway may
                  require additional time to reflect the credit.
                </li>
              </ul>
            </PolicySection>

            <PolicySection number="9" title="Payments and Cash on Delivery">
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>Cash on Delivery is not available for Shelf Collection orders.</li>
                <li>
                  Ready-to-Eat food charges must be paid using the payment option
                  shown during ordering. Where offered, only the third-party
                  rider fee may be payable directly to the rider on delivery.
                </li>
                <li>
                  Customers must verify the payee and amount before paying. We
                  are not responsible for payments sent to an unverified number,
                  UPI ID, or person.
                </li>
              </ul>
            </PolicySection>

            <PolicySection number="10" title="Fraudulent or Abusive Claims">
              <p className="mt-3">
                We maintain order, payment, communication, preparation,
                packaging, handover, and delivery records where available. We
                may decline unsupported claims, request additional verification,
                contest improper chargebacks, restrict future ordering, or
                report suspected fraud where there is evidence of fabricated or
                edited proof, duplicate refund requests, false non-delivery
                claims, deliberate product tampering, abusive conduct, or a
                repeated pattern of dishonest claims.
              </p>
              <p className="mt-3">
                This clause is not used to deny a genuine complaint merely
                because a customer has previously requested a valid remedy.
              </p>
            </PolicySection>

            <PolicySection number="11" title="How to Raise a Request">
              <p className="mt-3">
                Contact us with your order number and supporting information:
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-5">
                <a
                  href={`https://wa.me/${supportNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#1B4332] underline underline-offset-4"
                >
                  WhatsApp: +91 89782 98392
                </a>
                <a
                  href={`mailto:${supportEmail}`}
                  className="break-all font-semibold text-[#1B4332] underline underline-offset-4"
                >
                  {supportEmail}
                </a>
              </div>
              <p className="mt-3">
                We will acknowledge the complaint and may provide a reference
                for follow-up. Please cooperate with reasonable verification so
                the matter can be resolved fairly and promptly.
              </p>
            </PolicySection>

            <PolicySection number="12" title="Applicable Law">
              <p className="mt-3">
                This policy is intended to operate consistently with applicable
                Indian law, including the Consumer Protection Act, 2019 and the
                Consumer Protection (E-Commerce) Rules, 2020. Nothing in this
                policy excludes or limits a statutory consumer right that
                cannot legally be excluded or limited.
              </p>
              <p className="mt-3">
                By placing an order, the customer acknowledges this policy to
                the extent permitted by law. We may update it as our services,
                delivery methods, or legal obligations change. The version
                displayed when an order is placed applies to that order.
              </p>
            </PolicySection>
          </div>
        </section>
      </div>
    </main>
  );
}

function PolicySection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="font-serif text-2xl font-semibold text-[#132A13]">
        {number}. {title}
      </h2>
      {children}
    </section>
  );
}
