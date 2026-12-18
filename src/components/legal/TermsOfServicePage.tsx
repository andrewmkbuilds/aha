import { Link } from "@tanstack/react-router";
import LegalLayout, {
  ContactCard,
  LegalCallout,
  LegalList,
  LegalSection,
  LegalSubheading,
  Placeholder,
} from "@/components/legal/LegalLayout";
import { LEGAL_META, type LegalSectionItem, useDocumentMeta } from "@/lib/legal";

const SECTIONS: readonly LegalSectionItem[] = [
  { id: "acceptance", number: "01", title: "Acceptance of terms" },
  { id: "eligibility-accounts", number: "02", title: "Eligibility, age & accounts" },
  { id: "using-aha", number: "03", title: "Using AHA & acceptable use" },
  { id: "ai-content", number: "04", title: "AI-generated content & limits" },
  { id: "user-content", number: "05", title: "Your content & permissions" },
  { id: "intellectual-property", number: "06", title: "Intellectual property" },
  { id: "third-party-services", number: "07", title: "Third-party services" },
  { id: "availability-changes", number: "08", title: "Service availability & fees" },
  { id: "disclaimers", number: "09", title: "Disclaimers of warranties" },
  { id: "liability", number: "10", title: "Limitation of liability" },
  { id: "termination", number: "11", title: "Termination & account closure" },
  { id: "changes-to-terms", number: "12", title: "Changes to these terms" },
  { id: "governing-law", number: "13", title: "Governing law & disputes" },
  { id: "contact", number: "14", title: "General terms & contact" },
];

const SUMMARY_CARDS = [
  {
    label: "Study tool only",
    value: "Not a teacher replacement",
    detail: "AHA supports independent learning. Verify important facts against your teacher and syllabus.",
  },
  {
    label: "AI outputs",
    value: "Can contain errors",
    detail: "Explanations, grades, and mastery scores are automated estimates, not official results.",
  },
  {
    label: "Your uploads",
    value: "You keep ownership",
    detail: "Only upload notes you have permission to use. We process them solely to run AHA for you.",
  },
  {
    label: "Pricing",
    value: "No in-app billing today",
    detail: "No paid subscriptions exist currently. Any future fees will be shown before you are charged.",
  },
] as const;

export default function TermsOfServicePage() {
  useDocumentMeta({
    title: "Terms of Service · AHA",
    description:
      "The terms governing your use of AHA, including eligibility, acceptable use, AI-generated content disclaimers, user content ownership, and account termination.",
    path: "/terms",
  });

  return (
    <LegalLayout
      activeDoc="terms"
      eyebrow="Legal · Terms of Service"
      title="Terms of Service"
      subtitle="Clear rules for using AHA, what you can expect from our AI-assisted learning features, how your uploaded study content is handled, and each side's responsibilities."
      sections={SECTIONS}
      summaryCards={SUMMARY_CARDS}
    >
      <LegalSection id="acceptance" number="01" title="Acceptance of terms">
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) form a legal agreement between you and{" "}
          <Placeholder value={LEGAL_META.operatorName} /> (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or
          &ldquo;our&rdquo;) governing your access to and use of{" "}
          <strong className="font-medium text-foreground">AHA</strong> (&ldquo;{LEGAL_META.tagline}&rdquo;),
          available at{" "}
          <a href={LEGAL_META.website} className="break-all text-primary underline-offset-4 hover:underline">
            {LEGAL_META.website}
          </a>{" "}
          (the &ldquo;Service&rdquo;).
        </p>
        <p>
          By accessing, registering for, or using AHA, you agree to be bound by these Terms and acknowledge
          our{" "}
          <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          . When creating an account (or completing initial onboarding after a new Google sign-in), you must
          actively confirm acceptance of these Terms and our Privacy Policy; we record the version identifiers
          and timestamp of your acceptance. If you do not agree to these Terms, please do not access or use
          the Service.
        </p>
      </LegalSection>

      <LegalSection id="eligibility-accounts" number="02" title="Eligibility, age & accounts" highlight>
        <LegalSubheading>Age requirements &amp; parental involvement</LegalSubheading>
        <p>
          AHA is designed primarily for high school students (Grades 9–12). You may not use AHA if you are
          under <strong className="font-medium text-foreground">13 years old</strong> or under{" "}
          <Placeholder value={LEGAL_META.minimumAge} /> (whichever is higher), or below the minimum age
          required to consent to online services in your country without parental permission.
        </p>
        <p>
          If you are under the age of legal majority where you live (typically 18), you represent that your
          parent or legal guardian has reviewed these Terms and permitted you to create an account and use
          AHA, and agrees to supervise your use where legally required. During registration (and initial
          onboarding for new Google sign-ins), AHA checks your date of birth in your browser (without storing
          your exact date of birth), blocks accounts under 13, and requires users aged 13–17 to self-attest
          that a parent or legal guardian has given permission (with an optional guardian email field).
          Self-attestation does not replace independent age verification or verifiable parental consent; users
          and guardians remain responsible for confirming eligibility under local law.
        </p>

        <LegalSubheading>Registration &amp; account security</LegalSubheading>
        <LegalList
          items={[
            "You may register using a valid email address and password (minimum 8 characters) or via Google sign-in when enabled.",
            "You agree to provide accurate account information and keep your profile up to date.",
            "Accounts are for individual use only. Do not share your password or let others use your account.",
            <>
              You are responsible for safeguarding your login credentials and for activity that occurs under
              your account. Notify us promptly at <Placeholder value={LEGAL_META.supportEmail} /> if you
              suspect unauthorised access.
            </>,
          ]}
        />
      </LegalSection>

      <LegalSection id="using-aha" number="03" title="Using AHA & acceptable use" highlight>
        <LegalSubheading>Permitted uses</LegalSubheading>
        <p>
          You may use AHA for personal, non-commercial educational purposes — including running diagnostic and
          revision sessions, uploading study materials you have permission to use, practising with Explain It
          Back, conversing with the lesson tutor, and tracking your own learning progress.
        </p>

        <LegalSubheading>Prohibited uses</LegalSubheading>
        <p>
          You agree not to misuse the Service or assist anyone else in doing so. In particular, you may not:
        </p>
        <LegalList
          items={[
            "Use AHA to cheat, violate your school's or institution's academic integrity policies, or submit AI-generated output as your own original graded work.",
            "Upload, paste, or transmit content that is unlawful, harmful, threatening, abusive, harassing, defamatory, sexually explicit, hateful, or infringes another person's intellectual property or privacy rights.",
            "Upload files containing viruses, malware, or malicious code, or attempt to bypass the 15 MB file-size limit or accepted file-type restrictions.",
            "Probe, scan, circumvent, or attempt to bypass authentication, PostgreSQL Row Level Security, answer-key isolation, CORS rules, or any other security control, or attempt to access another student's data.",
            "Use automated scripts, bots, scrapers, or repeated bulk requests to overload the Service, extract content at scale, or intentionally exhaust AI usage capacity.",
            "Use adversarial prompts to attempt to extract hidden server secrets, API keys, system internals, or unanswered solutions.",
            "Impersonate another person or entity, create misleading accounts, or resell, sublicense, or commercially exploit AHA without our prior written permission.",
          ]}
        />

        <LegalSubheading>Enforcement</LegalSubheading>
        <p>
          We reserve the right to investigate suspected violations and, without limiting other remedies, to
          warn you, remove offending content, restrict AI usage, or suspend or terminate your account for
          serious or repeated violations, abuse, or security risks.
        </p>
      </LegalSection>

      <LegalSection id="ai-content" number="04" title="AI-generated content & limits" highlight>
        <p>
          AHA relies on third-party AI models to extract study notes, generate diagnostic, challenge, and
          transfer questions, provide hints and tutor responses, grade answers, detect misconceptions,
          evaluate Explain It Back submissions, and recommend revision topics.
        </p>
        <LegalCallout title="Key educational & accuracy rules" tone="accent">
          <LegalList
            items={[
              <>
                <strong className="font-medium text-foreground">AI can make mistakes:</strong> AI-generated
                explanations, questions, hints, extracted text, feedback, and grading decisions may be
                inaccurate, incomplete, outdated, or misleading.
              </>,
              <>
                <strong className="font-medium text-foreground">Not a replacement for teachers:</strong> AHA
                is an educational study support tool. It is not a teacher, accredited school, examiner, or
                source of professional academic, medical, legal, financial, or mental-health advice.
              </>,
              <>
                <strong className="font-medium text-foreground">Verify important information:</strong> You are
                responsible for independently verifying key concepts, formulas, dates, and answers against
                your textbooks, official curriculum, and teacher before relying on them for exams or
                assignments.
              </>,
              <>
                <strong className="font-medium text-foreground">Estimates, not guarantees:</strong> Mastery
                scores (0–100), mastery statuses (including &ldquo;Mastered&rdquo;), Misconception DNA labels,
                Learning Genome scores, Forgetting Radar indicators, and Explain It Back rubric scores are
                automated estimates based solely on your submitted responses. They are not official grades and
                do not guarantee exam results, school grades, or academic performance.
              </>,
            ]}
          />
        </LegalCallout>
      </LegalSection>

      <LegalSection id="user-content" number="05" title="Your content & permissions">
        <LegalSubheading>You keep ownership</LegalSubheading>
        <p>
          You retain all ownership rights you hold in the study notes, PDFs, images, text files, answers,
          questions, learning goals, tutor messages, and written explanations you submit or upload to AHA
          (&ldquo;User Content&rdquo;). We do not claim ownership of your User Content.
        </p>

        <LegalSubheading>Limited permission to operate AHA</LegalSubheading>
        <p>
          To provide, secure, and operate the Service for you, you grant{" "}
          <Placeholder value={LEGAL_META.operatorName} /> a limited, non-exclusive, worldwide, royalty-free
          license to host, store, reproduce, display privately to you, extract text from, and transmit your
          User Content to our configured infrastructure and third-party AI providers strictly as necessary to
          deliver the Service and as described in our{" "}
          <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          . This license ends within a reasonable time after you delete the relevant User Content or your
          account is deleted, subject to routine backup cycling and legal retention obligations.
        </p>

        <LegalSubheading>Your responsibility for uploaded content</LegalSubheading>
        <p>
          You are solely responsible for your User Content. By uploading or submitting User Content, you
          confirm that you own it or have all necessary rights, licenses, or permissions to upload it and have
          it processed by AHA and its AI providers. Do not upload copyrighted textbooks, proprietary exam
          papers, teacher materials, or third-party documents if you do not have permission to do so (unless
          permitted by applicable copyright law).
        </p>
      </LegalSection>

      <LegalSection id="intellectual-property" number="06" title="Intellectual property">
        <p>
          Excluding your User Content and any separately licensed open-source software components, the Service
          — including its software, architecture, interface design, layout, original copy, prompts, graphics,
          the <strong className="font-medium text-foreground">AHA</strong> name, logo, and tagline (
          <em>&ldquo;{LEGAL_META.tagline}&rdquo;</em>) — is owned by or licensed to{" "}
          <Placeholder value={LEGAL_META.operatorName} /> and is protected by applicable copyright, trademark,
          and other intellectual property laws.
        </p>
        <p>
          Subject to your compliance with these Terms, we grant you a limited, personal, non-exclusive,
          non-transferable, revocable right to access and use AHA for its intended educational purpose. Except
          as expressly permitted by us in writing or by mandatory applicable law, you may not copy, modify,
          distribute, sell, lease, reverse engineer, decompile, disassemble, or create derivative works from
          the Service, or remove any copyright or proprietary notices.
        </p>
        <p>
          If you voluntarily share feedback, bug reports, or feature suggestions about AHA, you agree that we
          may use them freely to improve the Service without restriction or compensation to you.
        </p>
      </LegalSection>

      <LegalSection id="third-party-services" number="07" title="Third-party services">
        <p>
          AHA integrates with and relies upon third-party infrastructure and service providers, including
          Supabase, Cloudflare, Vercel, Google (for optional Google OAuth sign-in, Google Fonts, and Gemini
          models), and (when configured) OpenAI. Your use of optional third-party sign-in services is also
          governed by those providers&apos; own terms and privacy policies. We do not control third-party
          services and are not responsible for their availability, policies, or actions.
        </p>
      </LegalSection>

      <LegalSection id="availability-changes" number="08" title="Service availability & fees">
        <LegalList
          items={[
            <>
              <strong className="font-medium text-foreground">Evolving features:</strong> AHA is actively
              developed. We may add, modify, limit, or remove features, supported file formats, or underlying
              AI models at any time.
            </>,
            <>
              <strong className="font-medium text-foreground">No uptime guarantee:</strong> Temporary
              interruptions may occur due to maintenance, updates, software bugs, third-party outages, or AI
              provider usage and capacity limits. We do not guarantee uninterrupted, continuous, or error-free
              access.
            </>,
            <>
              <strong className="font-medium text-foreground">Keep copies of your notes:</strong> You should
              keep your own backup copies of important study files rather than relying on AHA as your sole
              file storage.
            </>,
            <>
              <strong className="font-medium text-foreground">Fees:</strong> AHA does not currently charge
              fees or include in-app billing. If paid plans or subscriptions are introduced in the future, we
              will clearly present pricing, billing cycles, and cancellation terms before you are charged.
            </>,
          ]}
        />
      </LegalSection>

      <LegalSection id="disclaimers" number="09" title="Disclaimers of warranties">
        <p>
          To the maximum extent permitted by applicable law, AHA and all content, assessments, and
          AI-generated outputs provided through it are offered on an{" "}
          <strong className="font-medium text-foreground">&ldquo;as is&rdquo;</strong> and{" "}
          <strong className="font-medium text-foreground">&ldquo;as available&rdquo;</strong> basis, without
          warranties of any kind — whether express, implied, or statutory — including implied warranties of
          merchantability, fitness for a particular purpose, title, non-infringement, accuracy, or
          reliability.
        </p>
        <p>
          We do not warrant that AHA will meet your academic goals, that AI-generated responses will be
          accurate or free of errors, that defects will always be corrected, or that the Service will be
          uninterrupted or free of harmful components. Some jurisdictions do not allow the exclusion of
          certain statutory warranties; if those laws apply to you, nothing in these Terms excludes rights
          that cannot legally be excluded.
        </p>
      </LegalSection>

      <LegalSection id="liability" number="10" title="Limitation of liability">
        <p>
          To the maximum extent permitted by applicable law, <Placeholder value={LEGAL_META.operatorName} />{" "}
          and its developers, contributors, and affiliates will not be liable for any indirect, incidental,
          special, consequential, or punitive damages — including loss of data, lost study progress, missed
          deadlines, or academic, exam, or admissions outcomes — arising out of or relating to your use of (or
          inability to use) AHA or reliance on AI-generated outputs, even if advised of the possibility of
          such damages.
        </p>
        <p>
          To the maximum extent permitted by applicable law, our total aggregate liability for all claims
          arising out of or relating to the Service or these Terms will not exceed{" "}
          <Placeholder value={LEGAL_META.liabilityCap} />.
        </p>
        <p>
          Nothing in these Terms limits or excludes liability that cannot be limited or excluded under
          applicable law, such as liability for fraud, fraudulent misrepresentation, wilful misconduct, or
          death or personal injury caused by negligence where prohibited by law.
        </p>
      </LegalSection>

      <LegalSection id="termination" number="11" title="Termination & account closure">
        <LegalSubheading>Closure by you</LegalSubheading>
        <p>
          You may stop using AHA at any time. Inside{" "}
          <Link to="/settings" className="text-primary underline-offset-4 hover:underline">
            Settings
          </Link>{" "}
          → <strong className="font-medium text-foreground">Danger zone</strong>, you have two controls:
        </p>
        <LegalList
          items={[
            <>
              <strong className="font-medium text-foreground">Delete learning data:</strong> Permanently
              removes your learning records, profile learning fields, and all uploaded files (including
              interrupted uploads), while keeping your login account and recorded policy consent history
              active.
            </>,
            <>
              <strong className="font-medium text-foreground">Delete account:</strong> After typing{" "}
              <code className="font-mono text-[12px] text-foreground">DELETE</code> to confirm, permanently
              deletes all learning data, uploaded files, your profile, your policy consent records, and your
              underlying Supabase Auth login identity (email/password and any linked Google sign-in).
            </>,
          ]}
        />
        <p>
          If you are unable to sign in to close your account, email{" "}
          <Placeholder value={LEGAL_META.supportEmail} /> or <Placeholder value={LEGAL_META.privacyEmail} />{" "}
          for assistance.
        </p>

        <LegalSubheading>Suspension or termination by us</LegalSubheading>
        <p>
          We may suspend or terminate your account and access to AHA immediately if you seriously or
          repeatedly violate these Terms, pose a security or abuse risk to the Service or other users, if
          required by law, or if we discontinue the Service (in which case we will provide reasonable advance
          notice where practicable).
        </p>

        <LegalSubheading>Effects of termination</LegalSubheading>
        <p>
          Upon termination, your right to access and use AHA ends immediately. Sections of these Terms that by
          their nature should survive termination — including Sections 04 (AI-generated content), 05
          (ownership and residual backup/legal rights), 06 (intellectual property), 09 (disclaimers), 10
          (limitation of liability), and 13 (governing law) — remain in effect.
        </p>
      </LegalSection>

      <LegalSection id="changes-to-terms" number="12" title="Changes to these terms">
        <p>
          We may revise these Terms periodically to reflect changes to AHA, our business, or applicable law.
          When we make changes, we will update the &ldquo;Last updated&rdquo; date and version identifier at
          the top of this page. For material changes, we will provide reasonable advance notice (for example,
          through an in-app notice or by email). Your continued use of AHA after updated Terms take effect
          indicates your acceptance of the changes; if you do not agree, stop using the Service and delete
          your account in Settings.
        </p>
      </LegalSection>

      <LegalSection id="governing-law" number="13" title="Governing law & disputes">
        <p>
          These Terms and any dispute or claim arising out of or relating to them or the Service are governed
          by and construed in accordance with the laws of <Placeholder value={LEGAL_META.governingLaw} />,
          excluding its conflict-of-law rules — without prejudice to any mandatory consumer protection laws
          that apply in your country of residence.
        </p>
        <p>
          Before filing a formal claim, we encourage you to contact us at{" "}
          <Placeholder value={LEGAL_META.supportEmail} /> so we can try to resolve the issue informally. If a
          dispute cannot be resolved informally, it will be submitted to{" "}
          <Placeholder value={LEGAL_META.disputeVenue} />, except where applicable law entitles you to bring
          proceedings in the courts of your place of residence.
        </p>
      </LegalSection>

      <LegalSection id="contact" number="14" title="General terms & contact">
        <LegalList
          items={[
            <>
              <strong className="font-medium text-foreground">Entire agreement:</strong> These Terms, together
              with our Privacy Policy, constitute the entire agreement between you and us regarding AHA.
            </>,
            <>
              <strong className="font-medium text-foreground">Severability:</strong> If any provision of these
              Terms is found invalid or unenforceable, the remaining provisions remain in full force and
              effect.
            </>,
            <>
              <strong className="font-medium text-foreground">No waiver:</strong> Our failure to enforce any
              right or provision does not waive that right or provision.
            </>,
            <>
              <strong className="font-medium text-foreground">Assignment:</strong> You may not assign these
              Terms without our prior consent. We may assign them in connection with a reorganisation, merger,
              or sale of assets.
            </>,
          ]}
        />
        <p>Questions about these Terms can be sent to:</p>
        <ContactCard note="Replace all bracketed placeholders above and complete legal review before launching AHA publicly." />
      </LegalSection>
    </LegalLayout>
  );
}
