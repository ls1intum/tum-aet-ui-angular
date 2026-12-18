import { Controls, Description, Heading, Markdown, Primary, PureArgsTable, Stories, Subheading, Title, useOf } from '@storybook/addon-docs/blocks';
import { type ComponentProps, useEffect, useState } from 'react';
import { getService } from 'storybook/preview-api';

type Rows = Extract<ComponentProps<typeof PureArgsTable>, { rows: unknown }>['rows'];

// Storybook 11's Angular docgen service is internal. Keep access here and check
// the rendered tables against the generated bindings in the built Docs tests.
function Bindings({ id }: { id: string }) {
    const [tables, setTables] = useState<{ name: string; rows: Rows }[]>([]);

    useEffect(() => {
        const { docgen } = getService('core/docgen', { internal: true }).queries;
        return docgen.subscribe({ id }, ({ data }) => {
            if (!data) return;
            // Each part has its own bindings. Example-only args and protected
            // members such as computed styles are not Angular inputs or outputs.
            const parts = [data, ...Object.values(data.subcomponents ?? {})];
            setTables(
                parts.flatMap(({ name, argTypes }) => {
                    const rows = Object.fromEntries(Object.entries(argTypes ?? {}).filter(([, arg]) => arg.table?.category === 'inputs' || arg.table?.category === 'outputs'));
                    return Object.keys(rows).length ? [{ name, rows }] : [];
                }),
            );
        });
    }, [id]);

    if (!tables.length) return null;
    return (
        <section aria-label="Angular bindings">
            <Heading>Inputs and outputs</Heading>
            {tables.map(({ name, rows }) => (
                <section key={name} aria-label={name}>
                    <Subheading>{name}</Subheading>
                    <PureArgsTable rows={rows} sort="requiredFirst" />
                </section>
            ))}
        </section>
    );
}

export function ComponentDocs() {
    const { story } = useOf('story', ['story']);
    const { controls } = story.parameters;
    // Storybook filters Controls by display name. An explicit control can
    // also start unset, for example a size inherited from the component.
    const keys = new Set([...Object.keys(story.initialArgs), ...Object.keys(story.argTypes)]);
    const editable = [...keys].flatMap((key) => {
        const { control, name, table } = story.argTypes[key] ?? {};
        if (typeof story.initialArgs[key] === 'function' || table?.disable || control === false || (typeof control === 'object' && control?.disable)) return [];
        return control || Object.hasOwn(story.initialArgs, key) ? [name ?? key] : [];
    });
    return (
        <>
            <Title />
            <Description of="meta" />
            <Heading>Example</Heading>
            <Description of={story.moduleExport} />
            <Primary />
            {!controls?.disable &&
                editable.length > 0 &&
                (story.subcomponents ? (
                    <Markdown>{`[Open the example in Canvas](./?path=/story/${story.id}) to edit its controls.`}</Markdown>
                ) : (
                    <>
                        <Heading>Controls</Heading>
                        <p>Change the preview without changing the code sample.</p>
                        <Controls include={controls?.include ?? editable} exclude={controls?.exclude} />
                    </>
                ))}
            <Stories title="Variants" includePrimary={false} />
            {/* Composition demos have local inputs for Controls. Their public API belongs to the linked SDK directives. */}
            {!story.tags.includes('sdk-parts') && <Bindings key={story.id} id={story.id.split('--')[0]} />}
        </>
    );
}
