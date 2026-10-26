import type { Metadata } from "next";
import {
  PolicyDocument,
  PolicyList,
  PolicySection,
  policyLinkClass,
} from "@/components/legal/PolicyDocument";
import { AnalyticsPreferences } from "@/components/analytics/AnalyticsPreferences";

const email = "bhagiskitchen.helpdesk@gmail.com";

export const metadata: Metadata = {
  title: "Privacy Policy | Bhagi's Kitchen",
  description:
    "Read how Bhagi's Kitchen handles customer information, orders, reviews and optional website analytics.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyDocument
      title="Privacy Policy"
      updated="26 October 2026"
      intro={
        <p>
          This policy explains how Bhagi&apos;s Kitchen collects, uses, stores,
          shares, and protects personal data when you use our Shelf Collection,
          Ready-to-Eat store, payment, delivery, review, and support services.
        </p>
      }
      notice={
        <>
          <strong>Payment safety:</strong> we never ask for your card PIN, UPI
          PIN, CVV, OTP, or banking password. Do not share these credentials
          with us, a rider, or anyone claiming to represent Bhagi&apos;s Kitchen.
        </>
      }
    >
      <PolicySection number={1} title="Who Is Responsible for Your Data">
        <p className="mt-3">
          Bhagi&apos;s Kitchen is the data fiduciary for personal data collected
          through this website and our direct order and support channels. Our
          contact for privacy questions and rights requests is {email}.
        </p>
      </PolicySection>

      <PolicySection number={2} title="Personal Data We Collect">
        <PolicyList>
          <li>
            <strong>Identity and contact data:</strong> name, mobile number,
            email address, and account details where account features are used.
          </li>
          <li>
            <strong>Order and delivery data:</strong> products, quantities,
            customizations, delivery slot, postal address, landmark, pincode,
            pickup choice, and precise map coordinates for local delivery.
          </li>
          <li>
            <strong>Payment records:</strong> amount, payment status, Razorpay
            order and payment identifiers, refund information, and fraud or
            chargeback records. Razorpay collects payment credentials directly;
            we do not receive or store complete card, bank, CVV, OTP, or UPI PIN
            details.
          </li>
          <li>
            <strong>Fulfilment records:</strong> order information, courier
            waybill, tracking events, proof of delivery, rider handover details,
            and order-status history.
          </li>
          <li>
            <strong>Communications and complaints:</strong> WhatsApp or email
            messages, support requests, call details you provide, photographs,
            videos, and other evidence submitted for a claim.
          </li>
          <li>
            <strong>Reviews and stories:</strong> name, area or location,
            rating, review text, product reference, moderation status, and any
            content voluntarily submitted for publication.
          </li>
          <li>
            <strong>Technical and security data:</strong> IP address, browser or
            device information, request logs, session identifiers, timestamps,
            and signals used to secure the service and investigate abuse.
          </li>
        </PolicyList>
        <p className="mt-3">
          Please do not include unnecessary medical, financial, identity, or
          other sensitive information in special instructions, reviews, or
          support messages.
        </p>
      </PolicySection>

      <PolicySection number={3} title="How We Collect Data">
        <PolicyList>
          <li>Directly from forms, checkout, reviews, and communications.</li>
          <li>
            Automatically when the service stores a cart or slot in browser
            session storage and records essential security or request logs.
          </li>
          <li>
            From payment, courier, delivery, hosting, and communication
            providers involved in an order or support request.
          </li>
        </PolicyList>
      </PolicySection>

      <PolicySection number={4} title="Why We Process Personal Data">
        <PolicyList>
          <li>To create, verify, prepare, deliver, and support orders.</li>
          <li>To process and reconcile payments, refunds, and order records.</li>
          <li>
            To calculate delivery, confirm serviceability, provide tracking,
            and coordinate pickup or rapid delivery.
          </li>
          <li>
            To answer questions, investigate complaints, moderate reviews, and
            publish approved reviews or testimonials.
          </li>
          <li>
            To prevent fraud, duplicate claims, payment abuse, unauthorized
            access, false reviews, and other misuse; and to establish, exercise,
            or defend legal claims.
          </li>
          <li>
            To comply with tax, accounting, food-safety, consumer-protection,
            payment, and other legal obligations.
          </li>
          <li>
            To send marketing only where you have requested or consented to it,
            with an option to stop future messages.
          </li>
        </PolicyList>
        <p className="mt-3">
          Processing is based on your consent, data voluntarily provided for a
          requested service, applicable law, or another use permitted under the
          Digital Personal Data Protection Act, 2023.
        </p>
      </PolicySection>

      <PolicySection number={5} title="Who Receives Data">
        <PolicyList>
          <li>
            <strong>Razorpay and banking networks</strong> for payment,
            verification, refunds, fraud checks, and dispute handling.
          </li>
          <li>
            <strong>Delhivery, Rapido, Uber, and other delivery providers</strong>{" "}
            for serviceability, shipment creation, tracking, and handover.
          </li>
          <li>
            <strong>Cloudflare and technical service providers</strong> for
            hosting, databases, media storage, security, and application
            operation.
          </li>
          <li>
            <strong>Google Analytics</strong> for optional website usage
            measurement, only if you allow analytics.
          </li>
          <li>
            <strong>WhatsApp, email, and authorized internal messaging tools</strong>{" "}
            when you contact us or when order details are sent to authorized
            team members for fulfilment.
          </li>
          <li>
            Professional advisers, regulators, law-enforcement bodies, courts,
            or payment providers where reasonably necessary or legally
            required.
          </li>
        </PolicyList>
        <p className="mt-3">
          We do not sell personal data. Providers receive only the information
          reasonably required for their role and process it under their own
          terms and applicable law. Some providers may process data outside
          India where legally permitted.
        </p>
      </PolicySection>

      <PolicySection number={6} title="Reviews and Public Content">
        <p className="mt-3">
          Reviews are moderated before publication. If approved, the submitted
          name, general location, rating, and review text may be publicly visible
          and associated with the relevant store or product. Do not submit
          another person&apos;s personal data, private information, or content
          you do not have permission to publish. You may request removal, subject
          to legal record-retention needs.
        </p>
      </PolicySection>

      <PolicySection number={7} title="Browser Storage and Cookies">
        <p className="mt-3">
          We use essential browser storage for functions such as cart contents,
          selected store mode, delivery slots, and session continuity. Payment,
          hosting, map, or linked third-party services may set their own
          essential cookies or collect technical data under their policies. We
          do not sell data for cross-site advertising.
        </p>
        <p className="mt-3">
          If you allow optional analytics, Google Analytics may use cookies and
          collect page visits, browser and device information to help us
          understand website use. The analytics tag does not load until you
          choose to allow it. You can change that choice here at any time.
        </p>
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ? <AnalyticsPreferences /> : null}
      </PolicySection>

      <PolicySection number={8} title="Retention and Deletion">
        <p className="mt-3">
          We keep personal data only for the period reasonably necessary for
          fulfilment, support, food-safety traceability, accounting, tax,
          payment reconciliation, fraud prevention, dispute handling, and legal
          compliance. Retention periods differ by record type. Browser cart and
          slot data may expire when the session ends, while order, payment,
          complaint, and audit records may be retained longer where required.
        </p>
        <p className="mt-3">
          Data will be erased or anonymized when its purpose and mandatory
          retention period end. A deletion request does not require us to erase
          records still needed to complete an order, comply with law, protect
          food safety, prevent fraud, or resolve a dispute.
        </p>
      </PolicySection>

      <PolicySection number={9} title="Security and Breach Response">
        <p className="mt-3">
          We use reasonable administrative, technical, and access-control
          safeguards. No system is completely secure, so customers must also
          protect their device, payment credentials, and communications. Where
          required by law, affected individuals and the competent authority will
          be notified of a personal-data breach.
        </p>
      </PolicySection>

      <PolicySection number={10} title="Your Rights and Responsibilities">
        <p className="mt-3">Subject to applicable law, you may request:</p>
        <PolicyList>
          <li>A summary of your personal data and how it is processed.</li>
          <li>Correction, completion, or updating of inaccurate data.</li>
          <li>Erasure where retention is no longer necessary or required.</li>
          <li>Withdrawal of consent for consent-based future processing.</li>
          <li>Grievance redressal and nomination where legally applicable.</li>
        </PolicyList>
        <p className="mt-3">
          We may verify identity before acting on a request. Requests must use
          authentic information and must not impersonate another person,
          conceal material facts, or be false or frivolous. Withdrawing consent
          does not invalidate earlier lawful processing and may prevent us from
          providing a requested service, but it will not stop fulfilment or
          legally required processing for an existing paid order.
        </p>
      </PolicySection>

      <PolicySection number={11} title="Children">
        <p className="mt-3">
          Our ordering service is intended for adults. We do not knowingly
          process a child&apos;s personal data for ordering without verifiable
          consent from a parent or lawful guardian where required. Contact us if
          you believe a child has submitted personal data without authorization.
        </p>
      </PolicySection>

      <PolicySection number={12} title="Third-Party Services">
        <p className="mt-3">
          Links or integrations with maps, couriers, payment services, WhatsApp,
          and other third parties are governed by their privacy practices. We
          are responsible for our own processing and for selecting processors as
          required by law, but we do not control independent third-party
          services you choose to use outside our service.
        </p>
      </PolicySection>

      <PolicySection number={13} title="Privacy Requests and Grievances">
        <p className="mt-3">
          Email{" "}
          <a href={`mailto:${email}`} className={policyLinkClass}>
            {email}
          </a>{" "}
          with the subject “Privacy Request” and include the phone number or
          email used for the relevant order. Do not send passwords, OTPs, or
          payment credentials. We will acknowledge and handle the request in
          accordance with applicable law. You may pursue remedies before the
          competent authority after using our grievance process where required.
        </p>
      </PolicySection>

      <PolicySection number={14} title="Changes and Governing Law">
        <p className="mt-3">
          We may update this policy to reflect legal, operational, or service
          changes. Material changes will be identified by a revised date and,
          where required, an additional notice or fresh consent. This policy is
          governed by Indian law, without limiting any mandatory right or forum
          available to a data principal or consumer.
        </p>
      </PolicySection>
    </PolicyDocument>
  );
}
