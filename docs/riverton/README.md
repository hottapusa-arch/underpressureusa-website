# Riverton illustration review

[Illustration standard 1.0](Illustration-standard.pdf) · [Four US Letter proofs](Riverton-samples.pdf)

These four proofs are separate from the classroom downloads. The existing teacher plans and the other sixteen lessons have not changed.

### K–2 • Water delivery

Can a child follow Drip’s cue and trace the route to the house?

![Drip points to the underground main between a tower and a house](sample-1.png)

### Grades 3–5 • Separate sewers

Do Piper and Bolt help students notice the two openings? Explain that this town has separate pipes before asking students to draw the routes.

![Piper and Bolt compare the bathroom sink and the street grate](sample-2.png)

### Grades 6–8 • Sewer collection

Can a student trace the building connections and explain a likely blockage without treating the diagram as proof?

![Three buildings above a sewer cutaway with normal flow arrows](sample-3.png)

### Grades 9–12 • Water pressure

Can a student tell the elevation difference from the pressure loss during flow? Gauge elevations are the reference points. The hydrants are landmarks.

![Profile of an uphill main with two gauge locations and test readings](sample-4.png)

### Production notes

The original ink reference is [Bolt’s Workshop](../../assets/downloads/bolts-workshop-activity.pdf). Check silhouettes against [Drip](../../assets/images/kids/drip.webp), [Piper](../../assets/images/kids/piper.webp) and [Bolt](../../assets/images/kids/bolt.webp) and the supplied activity book cover. New scene artwork is AI-generated from those references. The underground diagrams, labels and measurements are drawn separately in the PDF source.

Run `python build.py` here with ReportLab, PyMuPDF and the DejaVu fonts installed. Preserve the two source sheets in `art/`. For changes to a scene, update the crop geometry in `scene()` and realign every pipe to the new surface positions. Check scale and edge clarity at actual size. Current scenic proofs are approximately 151 and 169 ppi. Supply higher resolution masters or retrace before final print production. Type and diagram overlays are vector.

For approval, record the grade, topic, version, source permissions, teacher check, technical review, print check and date. Update the matching answer key if labels change. Keep each student download independent.
