import type { Metadata } from "next";
import {
  PolicyDocument,
  PolicyList,
  PolicySection,
  policyLinkClass,
} from "@/components/legal/PolicyDocument";
import { kitchenTransportDamage, refusingDamagedDelivery } from "@/lib/delivery-damage-policy";

const email = "bhagiskitchen.helpdesk@gmail.com";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy | Bhagi's Kitchen",
  description:
    "Learn about Bhagi's Kitchen's local fresh food delivery, Shelf Collection shipping and delivery support.",
  alternates: { canonical: "/shipping-policy" },
};

export default function ShippingPolicyPage() {
  return (
    <PolicyDocument
      title="Shipping & Delivery Policy"
      updated="14 December 2026"
      intro={
        <p>
          This policy covers parcel shipping for Shelf Collection products and
          local pickup or rapid delivery for freshly prepared Ready-to-Eat
          orders. The method, fees, service area, and timing shown or confirmed
          for an order apply to that order.
        </p>
      }
      notice={
        <>
          <strong>Please check your delivery information carefully.</strong>{" "}
          Incorrect addresses, map pins, phone numbers, unavailable recipients,
          or destination changes can make a perishable order non-deliverable and
          may create additional charges without a food refund.
        </>
      }
    >
      <PolicySection number={1} title="Delivery Services">
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[#D7E5D9] bg-[#F7FBF8] p-4">
            <p className="font-semibold text-[#132A13]">Shelf Collection</p>
            <p className="mt-1">
              Prepaid parcel delivery within India to serviceable pincodes,
              normally through Delhivery or another disclosed courier.
            </p>
          </div>
          <div className="rounded-lg border border-[#F3D8D9] bg-[#FFF7F7] p-4">
            <p className="font-semibold text-[#9F1F2A]">Ready-to-Eat</p>
            <p className="mt-1">
              Self pickup or local rapid delivery within the service area shown
              in the cart, using Rapido, Uber, or another available rider.
            </p>
          </div>
        </div>
        <p className="mt-3">
          We do not currently offer international shipping. Availability may be
          restricted by product, pincode, distance, weather, rider supply,
          courier rules, or law.
        </p>
      </PolicySection>

      <PolicySection number={2} title="Processing and Preparation">
        <PolicyList>
          <li>
            Shelf orders are generally processed within 1–2 business days after
            payment confirmation. Customized, bulk, promotional, or peak-period
            orders may take longer.
          </li>
          <li>
            Ready-to-Eat orders are prepared against the selected and confirmed
            meal slot. Order cutoffs and available slots are displayed in the
            cart and may change with kitchen capacity.
          </li>
          <li>
            Processing and preparation estimates begin only after successful
            payment and order acceptance. We may contact the customer before
            accepting an unusual, bulk, distant, or customized order.
          </li>
        </PolicyList>
      </PolicySection>

      <PolicySection number={3} title="Estimated Delivery Times">
        <PolicyList>
          <li>
            Shelf standard delivery is generally estimated at 5–7 business days
            after dispatch. Any faster option applies only when specifically
            offered and paid for.
          </li>
          <li>
            Ready-to-Eat delivery is targeted to the confirmed meal slot, but
            the rider&apos;s arrival time is an estimate rather than an exact
            appointment.
          </li>
          <li>
            Estimates may be affected by preparation, traffic, weather,
            holidays, courier capacity, access restrictions, government action,
            natural events, or other force-majeure circumstances.
          </li>
        </PolicyList>
        <p className="mt-3">
          A short operational delay does not automatically create a right to
          compensation. A materially late order will be reviewed under our
          Cancellation &amp; Refund Policy and applicable law, including whether
          the delay resulted from us, our arranged provider, the customer, or
          force majeure.
        </p>
      </PolicySection>

      <PolicySection number={4} title="Charges and Payment">
        <PolicyList>
          <li>
            Shelf shipping charges are calculated from destination,
            serviceability, weight, dimensions, and applicable offers, then
            displayed before payment.
          </li>
          <li>
            Ready-to-Eat delivery fees are calculated from the confirmed
            location and distance. Any free-delivery reward applies only when
            its cart threshold and distance conditions are satisfied.
          </li>
          <li>
            Where the cart permits “food only” payment, the disclosed rider fee
            is payable directly to the rider. Otherwise the displayed food and
            delivery total is collected online.
          </li>
          <li>
            Waiting, destination changes, re-delivery, return-to-origin, or
            cancellation charges caused by customer action are additional and
            payable by the customer.
          </li>
        </PolicyList>
      </PolicySection>

      <PolicySection number={5} title="Customer Delivery Responsibilities">
        <PolicyList>
          <li>
            Provide a complete and accurate address, pincode, landmark, map pin,
            recipient name, and reachable 10-digit mobile number.
          </li>
          <li>
            Check that the location pin identifies the actual handover point,
            not merely the neighbourhood or a nearby road.
          </li>
          <li>
            Keep the phone available and arrange building, gate, security, or
            access permissions before the rider arrives.
          </li>
          <li>
            Inspect the parcel condition and verify the number of packages at
            handover where reasonably possible.
          </li>
        </PolicyList>
        <p className="mt-3">
          Address or phone corrections are accepted only before dispatch or
          rider booking where operationally possible. We are not responsible
          for loss, delay, or spoilage caused by incorrect customer-provided
          information.
        </p>
      </PolicySection>

      <PolicySection number={6} title="Failed Delivery and Refused Orders">
        <p className="mt-3">{refusingDamagedDelivery}</p>
        <p className="mt-3">
          If a delivery fails because the customer is unavailable,
          unreachable, refuses an undamaged parcel for a change of mind,
          supplies an incorrect location, denies access, or requests an
          unsupported destination change:
        </p>
        <PolicyList>
          <li>
            Ready-to-Eat food charges are non-refundable after preparation and
            dispatch because the food cannot be safely resold.
          </li>
          <li>
            Shelf products may be eligible for re-dispatch after return and
            inspection, but the original and new shipping charges, handling,
            return-to-origin fees, and any loss caused by the failure may be
            deducted where permitted by law.
          </li>
          <li>
            A perishable, customized, opened, damaged, or non-resalable return
            is not eligible for a change-of-mind refund.
          </li>
        </PolicyList>
      </PolicySection>

      <PolicySection number={7} title="Self Pickup and Customer-Booked Riders">
        <PolicyList>
          <li>
            Self-pickup orders are fulfilled when handed over at the confirmed
            pickup point. The customer must collect within the confirmed window.
          </li>
          <li>{kitchenTransportDamage}</li>
          <li>
            Quality loss caused solely by delayed pickup, delayed consumption,
            or storage after the handover is the customer&apos;s responsibility.
          </li>
          <li>
            If the customer independently books or authorizes a rider, that
            rider acts as the customer&apos;s collection agent. The damaged-delivery
            refusal process above applies at your doorstep. Other transport
            delays, loss, mishandling, or rider charges after sealed handover
            must be addressed with that provider.
          </li>
        </PolicyList>
        <p className="mt-3">
          This does not exclude responsibility for a verified defect or unsafe
          condition that existed before handover.
        </p>
      </PolicySection>

      <PolicySection number={8} title="Tracking and Proof of Delivery">
        <PolicyList>
          <li>
            Shelf tracking is shared when available and may require up to 24
            hours after dispatch to begin updating.
          </li>
          <li>
            Courier scans, GPS or map records, OTP confirmation, recipient or
            security confirmation, photographs, call logs, and rider messages
            may be used to investigate delivery disputes.
          </li>
          <li>
            A carrier status marked “Delivered” is evidence of delivery but
            does not prevent a customer from promptly reporting a genuine
            misdelivery with supporting details.
          </li>
        </PolicyList>
      </PolicySection>

      <PolicySection number={9} title="Damage, Missing Parcels, and Delays">
        <PolicyList>
          <li>
            Report Ready-to-Eat delivery concerns within 2 hours and visible
            Shelf parcel damage, leakage, missing items, or wrong items within
            24 hours.
          </li>
          <li>
            Provide the order number and describe the issue. Where you can safely
            do so, include unedited images or video of the packaging, label, seal,
            and item. If you accepted the parcel, keep the packaging until the
            investigation is complete.
          </li>
          <li>
            Report a Shelf parcel that has not arrived within 48 hours after the
            latest communicated estimate so we can raise a trace with the
            courier.
          </li>
        </PolicyList>
        <p className="mt-3">
          Cosmetic outer-packaging marks that do not affect the seal, quantity,
          quality, or food safety are not treated as product damage. Verified
          loss, unsafe damage, wrong delivery, or material delay will be
          remedied as required by our Cancellation &amp; Refund Policy and law.
        </p>
      </PolicySection>

      <PolicySection number={10} title="Food Handling After Delivery">
        <p className="mt-3">
          Follow storage, refrigeration, reheating, use-by, and serving
          instructions supplied with the product. Do not consume food that
          appears unsafe. Bhagi&apos;s Kitchen is not responsible for spoilage,
          contamination, or quality loss caused after delivery by delayed
          consumption, improper storage, reheating, handling, or transfer to a
          different container.
        </p>
      </PolicySection>

      <PolicySection number={11} title="Delivery Fraud and Abuse">
        <p className="mt-3">
          False non-delivery claims, manipulated evidence, collusion with a
          recipient or rider, repeated refusal, intentional provision of an
          incorrect location, or misuse of delivery rewards may lead to
          additional verification, refusal of unsupported claims, restriction
          of future service, contesting of chargebacks, and reporting of
          suspected fraud where appropriate. Genuine delivery complaints remain
          eligible for fair review.
        </p>
      </PolicySection>

      <PolicySection number={12} title="Contact and Applicable Terms">
        <p className="mt-3">
          For delivery assistance, email{" "}
          <a href={`mailto:${email}`} className={policyLinkClass}>
            {email}
          </a>{" "}
          or WhatsApp +91 89782 98392 with the order number. This Shipping &amp;
          Delivery Policy must be read with our Terms of Service and
          Cancellation &amp; Refund Policy. Nothing here excludes a mandatory
          consumer right or remedy under Indian law.
        </p>
      </PolicySection>
    </PolicyDocument>
  );
}
