<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Gives seeded tutors varied, believable bios, so search by meaning has
 * something to work with ("patient with weak students", "BUET admission").
 *
 * Demo data only: each bio is put together from phrases that fit the
 * tutor's own subjects, classes and experience, and is the same on every
 * run for the same tutor. Only profiles still carrying the generic seeded
 * bio are changed; real tutors' bios are never touched.
 */
class DemoTutorBioSeeder extends Seeder
{
    public const GENERIC_BIO = 'Experienced tutor available for regular classes.';

    private const STYLES = [
        'I am patient with weak and slow learners and never make a student feel bad for asking the same question twice.',
        'My classes are strict and disciplined: regular homework, weekly tests and a progress report for parents every month.',
        'I keep lessons friendly and interactive, with games and real-life examples so children actually enjoy studying.',
        'I focus on concepts first and then practise board-exam style questions until the student is confident.',
        'I help shy students speak up in class and build their confidence step by step.',
        'I teach students with attention problems in short, focused sessions with plenty of breaks.',
        'Parents tell me their children stopped being afraid of exams after a few months with me.',
        'I explain every topic in simple Bangla first, then in English, so nothing is memorised without understanding.',
    ];

    /** Phrases tied to a subject; a tutor gets ones that match what they teach. */
    private const SPECIALTIES = [
        'General Math' => ['I make math easy for students who are scared of it, starting from the basics.', 'Many of my students moved from failing marks to A+ in math.'],
        'Higher Math' => ['I prepare students for Math Olympiad and help them with difficult Higher Math problems.', 'Calculus and trigonometry are my favourite topics to teach.'],
        'Mathematics' => ['I coach university admission math for BUET, KUET and RUET entrance tests.'],
        'Physics' => ['I teach physics with simple experiments at home so the formulas make sense.', 'I prepare HSC students for engineering and medical admission physics.'],
        'Chemistry' => ['I make organic chemistry reactions easy to remember with charts and short tricks.'],
        'Biology' => ['I prepare students for the medical college admission test, with a focus on biology.', 'I draw diagrams for every biology chapter so students can recall them in the exam.'],
        'English' => ['I help students speak English fluently and improve their grammar and writing.', 'I prepare students for IELTS and spoken English, besides school English.'],
        'English Literature' => ['I teach O Level and A Level English Literature and essay writing for the Cambridge curriculum.'],
        'Bangla' => ['I help students with Bangla grammar, essays and creative writing.'],
        'ICT' => ['I teach ICT and basic programming in C and Python, and help with HSC ICT practicals.', 'I introduce young students to coding with Scratch and small projects.'],
        'CSE' => ['I teach programming, data structures and help university students with their CSE coursework.'],
        'Arabic' => ['I teach Arabic and Quran reading with correct tajweed.'],
        'Islamic Studies' => ['I teach Islamic Studies and Quran recitation, and work with madrasha students.'],
        'Accounting' => ['I make accounting simple for commerce students, with lots of ledger and journal practice.'],
        'Finance' => ['I help commerce students with finance and banking calculations.'],
        'Economics' => ['I teach economics with everyday examples from markets and prices in Bangladesh.'],
        'BBA' => ['I help BBA students with accounting, finance and business math courses.'],
        'General Science' => ['I teach general science with small home experiments for curious young students.'],
        'Statistics' => ['I teach statistics and help students with probability and data problems.'],
    ];

    private const LEVEL_LINES = [
        'primary' => ['I love teaching young children in primary school and building strong basics in reading and numbers.', 'I prepare class 5 students for scholarship exams.'],
        'high_school' => ['I have helped many SSC candidates get GPA 5.', 'I prepare students of class 8 for their board exams with regular model tests.'],
        'college' => ['I prepare HSC students for the board exam and university admission tests.'],
        'honors' => ['I also help university students with their semester courses and assignments.'],
    ];

    private const EXTRAS = [
        'I am available for online classes too.',
        'I can teach on weekends and in the evening.',
        'I am a former school teacher.',
        'I also have experience teaching at a coaching centre.',
        'I share short practice sheets after every class.',
        'I am punctual and never miss a class without notice.',
        'I prefer teaching one student at a time so I can give full attention.',
        'I am happy to teach two siblings together.',
    ];

    public function run(): void
    {
        $profiles = DB::table('tutor_profiles')
            ->where('bio', self::GENERIC_BIO)
            ->orWhereNull('bio')
            ->orderBy('id')
            ->get(['id', 'teachable_levels', 'experience_months']);

        if ($profiles->isEmpty()) {
            $this->command?->info('No tutor profiles with the generic seeded bio.');

            return;
        }

        $subjectNames = DB::table('tutor_subjects')
            ->join('subjects', 'subjects.id', '=', 'tutor_subjects.subject_id')
            ->whereIn('tutor_subjects.tutor_profile_id', $profiles->pluck('id'))
            ->get(['tutor_subjects.tutor_profile_id', 'subjects.name'])
            ->groupBy('tutor_profile_id')
            ->map(fn ($rows) => $rows->pluck('name')->all());

        foreach ($profiles->chunk(500) as $chunk) {
            DB::transaction(function () use ($chunk, $subjectNames): void {
                foreach ($chunk as $profile) {
                    DB::table('tutor_profiles')->where('id', $profile->id)->update([
                        'bio' => self::bio(
                            (int) $profile->id,
                            $subjectNames[$profile->id] ?? [],
                            (array) json_decode((string) $profile->teachable_levels, true),
                            (int) $profile->experience_months,
                        ),
                    ]);
                }
            });
        }

        $this->command?->info("Wrote demo bios for {$profiles->count()} tutor profiles.");
    }

    /**
     * @param  list<string>  $subjects
     * @param  list<string>  $levels
     */
    public static function bio(int $seed, array $subjects, array $levels, int $experienceMonths): string
    {
        mt_srand($seed);

        $pick = fn (array $items) => $items[mt_rand(0, count($items) - 1)];
        $sentences = [];

        $years = intdiv($experienceMonths, 12);
        $sentences[] = match (true) {
            $years >= 3 => "I have been teaching for {$years} years.",
            $years >= 1 => "I have {$years} year".($years > 1 ? 's' : '').' of tutoring experience.',
            default => 'I am new to tutoring but very committed to my students.',
        };

        $sentences[] = $pick(self::STYLES);

        $matching = array_values(array_intersect(array_keys(self::SPECIALTIES), $subjects));

        if ($matching !== []) {
            $subject = $pick($matching);
            $sentences[] = $pick(self::SPECIALTIES[$subject]);
        }

        $levels = array_values(array_intersect(array_keys(self::LEVEL_LINES), $levels));

        if ($levels !== []) {
            $sentences[] = $pick(self::LEVEL_LINES[$pick($levels)]);
        }

        if (mt_rand(0, 1) === 1) {
            $sentences[] = $pick(self::EXTRAS);
        }

        mt_srand();

        return implode(' ', $sentences);
    }
}
