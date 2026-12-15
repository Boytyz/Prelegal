import { useId, type ReactNode } from "react";
import type { NdaFormValues, PartyDetails } from "@/lib/nda/types";
import { US_STATES } from "@/lib/nda/us-states";

type Props = {
  values: NdaFormValues;
  onChange: (values: NdaFormValues) => void;
};

const CONTROL =
  "rounded-md border border-slate-300 bg-white text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400";
const INPUT = `${CONTROL} block w-full px-3 py-2`;

/** The key information of the Mutual NDA: the agreement terms and the two parties. */
export function NdaForm({ values, onChange }: Props) {
  const set = <K extends keyof NdaFormValues>(key: K, value: NdaFormValues[K]) =>
    onChange({ ...values, [key]: value });

  const statesListId = useId();

  return (
    <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
      <Section title="Agreement terms">
        <Field label="Purpose" hint="How Confidential Information may be used">
          {(props) => (
            <textarea
              {...props}
              rows={3}
              className={INPUT}
              value={values.purpose}
              onChange={(event) => set("purpose", event.target.value)}
            />
          )}
        </Field>

        <Field label="Effective Date">
          {(props) => (
            <input
              {...props}
              type="date"
              className={INPUT}
              value={values.effectiveDate}
              onChange={(event) => set("effectiveDate", event.target.value)}
            />
          )}
        </Field>

        <Choice
          legend="MNDA Term"
          hint="The length of this MNDA"
          value={values.mndaTermKind}
          onChange={(kind) => set("mndaTermKind", kind)}
          options={[
            {
              value: "expires",
              label: "Expires after",
              detail: (
                <>
                  <YearsInput
                    label="MNDA Term in years"
                    value={values.mndaTermYears}
                    disabled={values.mndaTermKind !== "expires"}
                    onChange={(years) => set("mndaTermYears", years)}
                  />
                  year(s) from the Effective Date
                </>
              ),
            },
            { value: "untilTerminated", label: "Continues until terminated" },
          ]}
        />

        <Choice
          legend="Term of Confidentiality"
          hint="How long Confidential Information is protected"
          value={values.confidentialityKind}
          onChange={(kind) => set("confidentialityKind", kind)}
          options={[
            {
              value: "years",
              label: "Lasts",
              detail: (
                <>
                  <YearsInput
                    label="Term of Confidentiality in years"
                    value={values.confidentialityYears}
                    disabled={values.confidentialityKind !== "years"}
                    onChange={(years) => set("confidentialityYears", years)}
                  />
                  year(s) from the Effective Date, longer for trade secrets
                </>
              ),
            },
            { value: "perpetuity", label: "In perpetuity" },
          ]}
        />

        <Field label="Governing Law" hint="The state whose laws govern the MNDA">
          {(props) => (
            <input
              {...props}
              type="text"
              list={statesListId}
              placeholder="Delaware"
              className={INPUT}
              value={values.governingLaw}
              onChange={(event) => set("governingLaw", event.target.value)}
            />
          )}
        </Field>
        <datalist id={statesListId}>
          {US_STATES.map((state) => (
            <option key={state} value={state} />
          ))}
        </datalist>

        <Field label="Jurisdiction" hint="The city or county and state whose courts hear disputes">
          {(props) => (
            <input
              {...props}
              type="text"
              placeholder="New Castle, DE"
              className={INPUT}
              value={values.jurisdiction}
              onChange={(event) => set("jurisdiction", event.target.value)}
            />
          )}
        </Field>

        <Field
          label="MNDA Modifications"
          hint="Optional. Any changes to the Standard Terms, one per line"
        >
          {(props) => (
            <textarea
              {...props}
              rows={3}
              className={INPUT}
              value={values.modifications}
              onChange={(event) => set("modifications", event.target.value)}
            />
          )}
        </Field>
      </Section>

      <PartySection
        title="Party 1"
        party={values.party1}
        onChange={(party) => set("party1", party)}
      />
      <PartySection
        title="Party 2"
        party={values.party2}
        onChange={(party) => set("party2", party)}
      />
    </form>
  );
}

function PartySection({
  title,
  party,
  onChange,
}: {
  title: string;
  party: PartyDetails;
  onChange: (party: PartyDetails) => void;
}) {
  const fields: { key: keyof PartyDetails; label: string; hint?: string }[] = [
    { key: "company", label: "Company" },
    { key: "name", label: "Signer name" },
    { key: "title", label: "Signer title" },
    { key: "noticeAddress", label: "Notice address", hint: "Email or postal address" },
  ];

  return (
    <Section title={title} description="Leave a field blank to complete it by hand when signing.">
      {fields.map(({ key, label, hint }) => (
        <Field key={key} label={label} hint={hint}>
          {(props) => (
            <input
              {...props}
              type="text"
              className={INPUT}
              value={party[key]}
              onChange={(event) => onChange({ ...party, [key]: event.target.value })}
            />
          )}
        </Field>
      ))}
    </Section>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="space-y-4">
      <legend className="text-base font-semibold text-slate-900">{title}</legend>
      {description && <p className="-mt-2 text-xs text-slate-500">{description}</p>}
      {children}
    </fieldset>
  );
}

/** A labelled control. The render prop receives the ids that tie it to its label and hint. */
function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (props: { id: string; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mb-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
      <div className="mt-1">{children({ id, "aria-describedby": hint ? hintId : undefined })}</div>
    </div>
  );
}

function Choice<Value extends string>({
  legend,
  hint,
  value,
  onChange,
  options,
}: {
  legend: string;
  hint: string;
  value: Value;
  onChange: (value: Value) => void;
  /** `detail` follows the label and is not part of it, so it can hold another control. */
  options: { value: Value; label: string; detail?: ReactNode }[];
}) {
  const name = useId();

  return (
    <fieldset>
      <legend className="text-sm font-medium text-slate-800">{legend}</legend>
      <p className="mb-2 text-xs text-slate-500">{hint}</p>
      <div className="space-y-1">
        {options.map((option) => (
          <div key={option.value} className="flex items-baseline gap-2 text-sm text-slate-800">
            <input
              type="radio"
              id={`${name}-${option.value}`}
              name={name}
              className="size-4 shrink-0 translate-y-0.5 accent-sky-700"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <div className="leading-8">
              <label htmlFor={`${name}-${option.value}`}>{option.label}</label>
              {option.detail}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function YearsInput({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (years: string) => void;
}) {
  return (
    <input
      type="number"
      min={1}
      step={1}
      inputMode="numeric"
      aria-label={label}
      disabled={disabled}
      className={`${CONTROL} mx-1.5 w-16 px-2 py-1`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
