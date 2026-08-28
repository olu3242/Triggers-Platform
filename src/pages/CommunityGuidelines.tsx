import { LegalPageLayout, LegalSection, LegalList } from '../components/legal/LegalPageLayout';

export function CommunityGuidelines() {
  return (
    <LegalPageLayout title="Community Guidelines" effectiveDate="March 15, 2026">
      <LegalSection title="1. Purpose">
        <p>
          TRIGGERS is built for meaningful, lawful, and constructive participation. We want a
          platform where ideas can be surfaced, validated, supported, and executed responsibly.
        </p>
      </LegalSection>

      <LegalSection title="2. Core Standard">
        <p>
          <strong>Use TRIGGERS in good faith.</strong>
        </p>
        <p>Engage in ways that are:</p>
        <LegalList
          items={[
            'Respectful',
            'Lawful',
            'Solution-oriented',
            'Non-abusive',
            'Non-violent',
            'Accountable',
          ]}
        />
      </LegalSection>

      <LegalSection title="3. Prohibited Conduct">
        <p>You may not use TRIGGERS to:</p>
        <LegalList
          items={[
            'Threaten or harm others',
            'Promote violence',
            'Support terrorism or extremism',
            'Incite unrest or unlawful disruption',
            'Harass, stalk, or intimidate',
            'Engage in hate speech or targeted abuse',
            'Coordinate sabotage or coercion',
            'Spread fraudulent or malicious content',
            'Impersonate others',
            'Manipulate sponsors, partners, or communities dishonestly',
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Non-Violence Rule">
        <p>
          <strong>
            TRIGGERS is a platform for peaceful, lawful, and constructive participation only.
          </strong>
        </p>
        <p>The platform strictly prohibits:</p>
        <LegalList
          items={[
            'Violence',
            'Threats',
            'Terrorism',
            'Extremism',
            'Unlawful insurgency',
            'Incitement',
            'Sabotage',
            'Intimidation',
            'Harassment',
            'Any attempt to organize unlawful action against lawful institutions or public safety',
          ]}
        />
      </LegalSection>

      <LegalSection title="5. Integrity of Contributions">
        <p>
          When submitting ideas, Triggers, proposals, sponsorship requests, or project materials:
        </p>
        <LegalList
          items={[
            'Be truthful',
            'Be clear',
            'Be respectful of evidence',
            'Avoid deceptive claims',
            'Disclose material facts where relevant',
          ]}
        />
      </LegalSection>

      <LegalSection title="6. Enforcement">
        <p>Violations may result in:</p>
        <LegalList
          items={[
            'Warnings',
            'Content removal',
            'Workflow suspension',
            'Account restriction',
            'Permanent bans',
            'Escalation where appropriate',
          ]}
        />
      </LegalSection>
    </LegalPageLayout>
  );
}