# How the readout is made

The readout answers one question. When the state's search shows a provider as accepting new patients, how often does that office say it is taking new Medicaid patients?

## The search

We use Colorado's public provider search at https://www.healthfirstcolorado.gov/find-doctors/ with the same settings every time:

- Health plan: Health First Colorado (Medicaid)
- "Accepting New Patients": checked
- Provider type: Any Provider Type
- View: List

## Where and what we search

We search from ten ZIP codes, the same ten every month:

- 80204 Denver
- 80010 Aurora
- 80909 Colorado Springs
- 81001 Pueblo
- 80521 Fort Collins
- 80631 Greeley
- 81501 Grand Junction
- 81301 Durango
- 81101 Alamosa
- 80751 Sterling

In each ZIP code we run four searches, one for each kind of care. That is 40 searches a month.

- Pediatrics: the search's Pediatrics specialty
- Women's care: Obstetrics in Denver, Colorado Springs, Fort Collins, Grand Junction and Alamosa, and Gynecology in Aurora, Pueblo, Greeley, Durango and Sterling
- Primary care: the search's Family Practice specialty
- Endocrinology: the search's Endocrinology specialty

The searches are run in a fixed order: ZIP code by ZIP code as listed above, and within each ZIP code pediatrics, women's care, primary care, then endocrinology.

## Which listing we take

Nobody picks the office. Each search gives at most one listing, chosen by its place in the results.

Every month has a position from 1 to 10. In January 2027 it is 1. Each month after that it moves one place down the list, and after 10 it returns to 1.

For each search:

1. **Distance.** Start with a 10 mile radius. If the list is shorter than the month's position, widen the radius in steps (10, 30, 50, 100 miles) until the list is long enough or the radius reaches 100 miles.
2. **Position.** Count down the list to the month's position, in the order the search shows it. After any change of radius, count again from the top. If the list at 100 miles is shorter than the position, keep counting from the top again until the count is reached.
3. **One office, one call.** If that listing's phone number was already drawn, this month or in the two months before, move to the next listing down, going back to the top after the last one. Note each skip. No office is called twice in three months.
4. **Only offices already drawn.** If every listing on the list is an office already drawn, widen the radius one step and go back to step 2. At 100 miles, record that every listing was an office already drawn.
5. **Nothing listed.** If the list at 100 miles is empty, record that the search found no listing.

Before any call, each listing is checked against the national provider registry. That check is for our own notes and is not published.

## The call

Each office gets one short call. If nobody answers, we try once more on a different day. That is two attempts at most.

The caller says who they are and why they are calling. Nobody poses as a patient. Every office is asked the same five questions:

1. The state lists [name] at this office. Is that right?
2. Do you accept Health First Colorado?
3. Are you taking new Health First Colorado patients right now?
4. Who keeps your directory listings up to date?
5. If someone checked this with you every three months, would you prefer a text, an email, a phone call, or something else?

The first three questions produce the published figures. The last two help us learn how offices keep listings current.

## What each line means

- **Answered within two calls.** A person at the office picked up on the first or second attempt. Voicemail, or a phone menu that never reaches a person, counts as not answered.
- **Confirmed the listed provider at that office.** The person said the provider or practice named in the listing is at that office.
- **Said they accept Health First Colorado.** A plain yes. "Not sure" does not count.
- **Said they are taking new Medicaid patients.** A plain yes. A waitlist does not count, and neither does "not sure".

Each line counts only the offices that said yes on every line above it.

The **likely range** beside the last line shows how far a sample this small can be from the truth. It is a 95 percent Wilson interval. With 40 listings, one month's figure can be off by about 15 points in either direction.

Two kinds of search are left out of the count, and each is reported on its own line: searches that found no listing within 100 miles, and searches where every listing within 100 miles was an office already drawn.

From the third month on we also report each kind of care on its own, and one figure for all four together, pooling the latest three months of calls. The three months move forward by one each month. Each kind of care rests on about 30 listings, so its likely range is wider.

## What we publish

Counts and percentages only. We never publish the name of an office, a clinic or a clinician. The call sheets are not shared.

The draw can be repeated from this page, so a reader could find which offices were called. We publish no office's answers, and we hold back any figure that would show how a single office answered. In practice:

- **None or all.** When a count is zero, or is every listing in its group, we print "at most 1" or "at least" one fewer than the group, with no percentage.
- **Small groups.** A figure that rests on fewer than 10 listings is not published.
- **Nothing to subtract.** If one kind of care is held back, all four are, because the missing one could be worked out from the other three. If one of the three pooled months was printed as "at most" or "at least", the pooled figures are held back too.

## Limits

- It is about 40 listings a month, not the whole directory.
- Offices answer for themselves. We do not test whether a new patient can get an appointment.
- It is one moment in time. A listing, or an office's answer, can change the next day.
- It covers four kinds of care in ten ZIP codes. It is not a statewide average, and it says nothing about other kinds of care such as behavioral health or dental.
- Every listing is drawn with "Accepting New Patients" checked. The readout tests that claim. It does not measure listings without it.

Questions and corrections are welcome at nick@lighthousehlth.com.
