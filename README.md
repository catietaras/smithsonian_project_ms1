# The Story of Seven Revolutionary War Widows’ Pensions

Catie Taras · Parsons School of Design · Major Studio 1 · Project 02

[View the interactive project](https://catietaras.github.io/smithsonian_project_ms1/)

## Abstract

How long did Revolutionary War widows wait for a pension, and why? I searched transcriptions of 78,745 Revolutionary War pension files from the National Archives for widows’ claims. I identified 8,368 files with a benefit start date and a certificate date, then matched an application date to a certificate in 1,427 of those files. The first scatter plot shows how far back benefits counted. The second shows how long it took to issue a certificate after a widow filed. The certificate date is the endpoint in both plots because first-payment dates were rarely documented.

The median gap from benefit start to certificate was 3.63 years, and the median from filing to certificate was 146 days. I chose seven files with enough evidence to follow the widows’ claims on a timeline of pension laws. Mary Walden waited nearly 12 years after her second husband died before a new law let her apply. Her certificate was issued 59 days after she filed. Pamela Allen died while her claim was pending, and her certificate named her surviving children six years later. Their files show how eligibility, required evidence, and decisions by officials could affect when a widow received a certificate.

## Screenshots

1. Project opening

   ![Project title on the opening screen](screenshots/01-project-opening.png)

2. Benefit start to certificate

   ![Scatter plot of benefit-start-to-certificate gaps for 8,368 files, grouped by legal period](screenshots/02-benefit-start-to-certificate.png)

3. Application to certificate

   ![Scatter plot of application-to-certificate gaps for 1,427 matched files](screenshots/03-application-to-certificate.png)

4. Dinah Van Cleef and the 1836 law

   ![Timeline showing Dinah Van Cleef’s open record box, testimony, and why she qualified in 1836](screenshots/04-dinah-van-cleef.png)

5. Esther Damon and the conclusion

   ![Timeline ending with Esther Damon’s pension increase and death, followed by the conclusion](screenshots/05-esther-damon-and-conclusion.png)

## Code and data

The static website is in [`sites/pension-delay-story/dist/`](sites/pension-delay-story/dist/). Its two chart datasets are [the 8,368 benefit-start and certificate pairs](sites/pension-delay-story/dist/assets/screened-pension-gaps.json) and [the 1,427 application and certificate pairs](sites/pension-delay-story/dist/assets/widow-filing-to-certificate.json). The timeline links to the original records and laws.

Run the site locally from the repository root:

```sh
python3 -m http.server 8000 --directory sites/pension-delay-story/dist
```

Open [http://localhost:8000/](http://localhost:8000/).
