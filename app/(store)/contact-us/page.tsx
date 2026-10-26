import type { Metadata } from "next";
import Link from "next/link";
import {
  PolicyDocument,
  PolicyList,
  PolicySection,
  policyLinkClass,
} from "@/components/legal/PolicyDocument";

const email = "bhagiskitchen.helpdesk@gmail.com";
const phoneDisplay = "+91 89782 98392";
const phoneLink = "918978298392";

export const metadata: Metadata = {
  title: "Contact Bhagi's Kitchen | Orders & Support",
  description:
    "Contact Bhagi's Kitchen for help with fresh food, Shelf Collection orders, delivery, payments or feedback.",
  alternates: { canonical: "/contact-us" },
};

export default function ContactUsPage() {
  return (
    <PolicyDocument
      title="Contact & Customer Support"
      updated="27 September 2026"
      intro={
        <p>
          Contact Bhagi&apos;s Kitchen for help with Shelf Collection parcels,
          Ready-to-Eat orders, payments, food safety, privacy requests, or a
          formal grievance. Sharing the right order details at the start helps
          us investigate quickly and fairly.
        </p>
      }
      notice={
        <>
          <strong>Protect your payment details.</strong>{" "}
          We will never ask for
          your card PIN, CVV, OTP, UPI PIN, or screen-sharing access. Do not pay
          an unknown account claiming to represent Bhagi&apos;s Kitchen.
        </>
      }
    >
      <PolicySection number={1} title="Support Channels">
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <a
            href={`https://wa.me/${phoneLink}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-[#D7E5D9] bg-[#F7FBF8] p-4 transition-colors hover:border-[#7EAA8B]"
          >
            <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#52796F]">
              WhatsApp
            </span>
            <span className="mt-1 block font-semibold text-[#132A13]">
              {phoneDisplay}
            </span>
            <span className="mt-1 block text-xs text-[#52796F]">
              Fastest for active orders and delivery help
            </span>
          </a>
          <a
            href={`mailto:${email}`}
            className="rounded-lg border border-[#D7E5D9] bg-[#F7FBF8] p-4 transition-colors hover:border-[#7EAA8B]"
          >
            <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#52796F]">
              Email
            </span>
            <span className="mt-1 block break-all font-semibold text-[#132A13]">
              {email}
            </span>
            <span className="mt-1 block text-xs text-[#52796F]">
              Best for evidence, privacy requests, and grievances
            </span>
          </a>
        </div>
        <p className="mt-4">
          <strong>Support hours:</strong> Monday to Saturday, 10:00 AM to 10:00
          PM; Sunday, 10:00 AM to 7:00 PM (India Standard Time). Active delivery
          issues should be reported immediately; messages outside support hours
          are reviewed when support resumes.
        </p>
      </PolicySection>

      <PolicySection number={2} title="What to Include">
        <PolicyList>
          <li>Order number and whether it is Shelf or Ready-to-Eat.</li>
          <li>Name and phone number used for the order.</li>
          <li>Product, quantity, delivery or pickup time, and a clear issue summary.</li>
          <li>
            Unedited photographs or video of the outer package, label, seal,
            product, and issue where damage, leakage, shortage, or a wrong item
            is reported.
          </li>
          <li>
            Payment reference and a redacted statement screenshot for payment
            issues. Hide full card, bank, and UPI credentials.
          </li>
        </PolicyList>
        <p className="mt-3">
          Keep the item and all packaging while a complaint is being reviewed,
          unless keeping it would create a health or safety risk.
        </p>
      </PolicySection>

      <PolicySection number={3} title="Urgent Food-Safety Concerns">
        <p className="mt-3">
          Stop consuming the product and contact us immediately if food appears
          contaminated, spoiled, incorrectly labelled, tampered with, or causes
          a suspected adverse reaction. Preserve the product, label, packaging,
          and proof of purchase safely for investigation. Seek appropriate
          medical care for any urgent health concern; customer support is not an
          emergency or medical service.
        </p>
      </PolicySection>

      <PolicySection number={4} title="Order and Delivery Complaints">
        <p className="mt-3">
          Time-sensitive reporting windows and available remedies are set out in
          our{" "}
          <Link href="/shipping-policy" className={policyLinkClass}>
            Shipping &amp; Delivery Policy
          </Link>{" "}
          and{" "}
          <Link href="/refund-policy" className={policyLinkClass}>
            Cancellation &amp; Refund Policy
          </Link>
          . We may compare your report with packing records, payment data,
          courier scans, map or GPS data, call logs, rider communications,
          delivery photographs, OTP confirmation, and recipient confirmation.
          Genuine complaints remain eligible for fair review even when evidence
          needs to be reconciled.
        </p>
      </PolicySection>

      <PolicySection number={5} title="Fraud, Impersonation, and Abuse">
        <p className="mt-3">
          Report a suspicious payment request, fake account, or person claiming
          to represent Bhagi&apos;s Kitchen using the official channels above.
          Include screenshots and the number or account involved, but do not
          engage further or disclose credentials.
        </p>
        <p className="mt-3">
          False complaints, altered evidence, duplicate refund requests,
          dishonest chargebacks, threats, harassment, and collusion with a rider
          or recipient are prohibited. We may verify a claim, preserve evidence,
          restrict abusive communications or future service, contest improper
          chargebacks, and report suspected fraud. These controls will not be
          used to silence a genuine complaint or lawful consumer claim.
        </p>
      </PolicySection>

      <PolicySection number={6} title="Privacy and Data Requests">
        <p className="mt-3">
          For access, correction, deletion, consent withdrawal, or another
          privacy request, email us with the subject <strong>Privacy Request</strong>.
          We may verify your identity before disclosing or changing personal
          data. How we handle data is explained in our{" "}
          <Link href="/privacy-policy" className={policyLinkClass}>
            Privacy Policy
          </Link>
          .
        </p>
      </PolicySection>

      <PolicySection number={7} title="Designated Grievance Officer">
        <div className="mt-4 rounded-lg border border-[#D7E5D9] bg-[#F7FBF8] p-5">
          <p className="font-semibold text-[#132A13]">
            Designated Grievance Officer, Bhagi&apos;s Kitchen
          </p>
          <p className="mt-2">
            Near MVSR College, Nadergul, Hyderabad, Telangana - 501501
          </p>
          <p>
            Email:{" "}
            <a href={`mailto:${email}`} className={policyLinkClass}>
              {email}
            </a>
          </p>
          <p>
            WhatsApp/Phone:{" "}
            <a href={`https://wa.me/${phoneLink}`} className={policyLinkClass}>
              {phoneDisplay}
            </a>
          </p>
          <p className="mt-2">FSSAI Licence No. 23625028005990</p>
        </div>
        <p className="mt-3">
          Write <strong>Formal Grievance</strong> in the email subject and include
          the details listed above. We will acknowledge an e-commerce grievance
          within 48 hours and aim to resolve it within one month, or within any
          shorter period required by applicable law. Complex matters may require
          further evidence, but we will keep you informed.
        </p>
      </PolicySection>

      <PolicySection number={8} title="External Escalation">
        <p className="mt-3">
          We encourage you to let us investigate first. Nothing on this page
          limits your right to approach an appropriate consumer forum,
          regulator, law-enforcement body, data-protection authority when
          operational, or food-safety authority. Food-safety concerns may also
          be submitted through the official{" "}
          <a
            href="https://fssai.gov.in/food-safety-connect"
            target="_blank"
            rel="noreferrer"
            className={policyLinkClass}
          >
            FSSAI Food Safety Connect portal
          </a>
          .
        </p>
      </PolicySection>
    </PolicyDocument>
  );
}
