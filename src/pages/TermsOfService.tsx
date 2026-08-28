import { LegalPageLayout, LegalSection, LegalSubsection, LegalList } from '../components/legal/LegalPageLayout';

export function TermsOfService() {
  return (
    <LegalPageLayout title="Terms of Service" effectiveDate="March 15, 2026">
      <LegalSection title="1. Introduction">
        <p>
          Welcome to TRIGGERS. TRIGGERS is a platform designed to help individuals, communities,
          organizations, partners, sponsors, and institutions identify, validate, coordinate,
          support, and track lawful initiatives, opportunities, and workflows.
        </p>
        <p>
          By accessing or using TRIGGERS, you agree to be bound by these Terms of Service,
          together with any referenced policies, guidelines, disclaimers, and additional terms
          that apply to specific platform features.
        </p>
        <p>
          <strong>If you do not agree, you may not use the platform.</strong>
        </p>
      </LegalSection>

      <LegalSection title="2. Meaning of 'Trigger'">
        <p>
          <strong>For the avoidance of doubt</strong>, the term "Trigger" as used on the TRIGGERS
          platform refers solely to a lawful, constructive, and validated initiative, opportunity,
          project, workflow, or coordinated action process.
        </p>
        <p>
          It does <strong>not</strong> refer to, imply, authorize, encourage, or permit:
        </p>
        <LegalList
          items={[
            'Violence',
            'Terrorism',
            'Extremism',
            'Unlawful disruption',
            'Insurrection',
            'Sabotage',
            'Harassment',
            'Intimidation',
            'Coercion',
            'Criminal enterprise',
            'Any attempt to undermine public safety, lawful institutions, or the rule of law',
          ]}
        />
        <p>
          Any interpretation or use of the word "Trigger" outside this definition is expressly
          rejected by the platform.
        </p>
      </LegalSection>

      <LegalSection title="3. Eligibility">
        <p>You may use TRIGGERS only if:</p>
        <LegalList
          items={[
            'You have legal capacity to enter into these Terms',
            'You are authorized to act on behalf of any organization you represent',
            'Your use complies with applicable law and platform rules',
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Lawful and Permitted Use">
        <p>
          You may use TRIGGERS only for <strong>lawful, peaceful, ethical, and constructive purposes</strong>.
        </p>
        <p>You agree not to use TRIGGERS to:</p>
        <LegalList
          items={[
            'Promote, plan, coordinate, support, or glorify violence',
            'Support terrorism, extremist activity, or unlawful militancy',
            'Incite unrest, sabotage, or unlawful disruption',
            'Threaten, harass, intimidate, or target others',
            'Organize unlawful action against lawful institutions',
            'Commit fraud or deception',
            'Evade sanctions, anti-corruption requirements, or export controls',
            'Misuse the platform, APIs, AI systems, or connected integrations for harmful or prohibited purposes',
          ]}
        />
      </LegalSection>

      <LegalSection title="5. Accounts and Access">
        <p>You are responsible for:</p>
        <LegalList
          items={[
            'Maintaining the confidentiality of your account credentials',
            'Ensuring information you provide is accurate',
            'All activity that occurs under your account',
          ]}
        />
        <p>
          TRIGGERS may suspend, restrict, or terminate access where necessary to protect platform
          integrity, user safety, legal compliance, or operational trust.
        </p>
      </LegalSection>

      <LegalSection title="6. User Content and Submissions">
        <p>
          You retain ownership of content you lawfully submit to TRIGGERS, subject to the rights
          you grant below.
        </p>
        <p>By submitting content, you represent that:</p>
        <LegalList
          items={[
            'You own it or have the right to submit it',
            'It does not knowingly infringe third-party rights',
            'It is not unlawful, deceptive, abusive, or prohibited',
            'Any claims you make are materially accurate to the best of your knowledge',
          ]}
        />
        <p>
          You grant TRIGGERS a limited, non-exclusive license to host, store, display, process,
          analyze, and use submitted content as necessary to operate, improve, secure, review,
          route, and administer the platform.
        </p>
      </LegalSection>

      <LegalSection title="7. Disclaimers">
        <p>
          TRIGGERS provides infrastructure, workflows, and coordination tools, but does{' '}
          <strong>not guarantee</strong>:
        </p>
        <LegalList
          items={[
            'Funding',
            'Sponsorship',
            'Approvals',
            'Project success',
            'Commercialization',
            'Market adoption',
            'Profitability',
            'Policy outcomes',
            'Social outcomes',
            'Legal sufficiency of user-submitted plans',
          ]}
        />
        <p>
          Use of the platform is at your own risk, subject to applicable law.
        </p>
      </LegalSection>

      <LegalSection title="8. Limitation of Liability">
        <p>
          To the fullest extent permitted by law, TRIGGERS and its affiliates shall not be liable
          for indirect, incidental, special, consequential, exemplary, or punitive damages, or for
          loss of data, profit, goodwill, opportunity, or business interruption arising from or
          related to platform use.
        </p>
      </LegalSection>

      <LegalSection title="9. Indemnification">
        <p>
          You agree to indemnify and hold harmless TRIGGERS and its affiliates from claims,
          damages, liabilities, costs, and expenses arising from:
        </p>
        <LegalList
          items={[
            'Your misuse of the platform',
            'Your unlawful conduct',
            'Your violation of these Terms',
            'Your infringement of third-party rights',
            'Your submitted content or connected projects',
          ]}
        />
      </LegalSection>

      <LegalSection title="10. Contact">
        <p>
          For legal or policy questions, contact:{' '}
          <a href="mailto:legal@triggers.example" className="text-blue-400 hover:underline">
            legal@triggers.example
          </a>
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}