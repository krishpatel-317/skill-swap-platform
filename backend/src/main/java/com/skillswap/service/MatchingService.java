package com.skillswap.service;

import com.skillswap.dto.MatchingDTO;
import com.skillswap.entity.Skill;
import com.skillswap.entity.User;
import com.skillswap.repository.SkillRepository;
import com.skillswap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Finds learning matches for the logged-in user:
 * 1) DIRECT SWAPS FIRST (me <-> B): I teach what B wants, B teaches what I want.
 * 2) 3-PERSON CIRCLES (me -> B -> C -> me): I teach B, B teaches C, C teaches me.
 *
 * Smart word matching:
 * - Exact normalized name match always matches and ranks first.
 * - Otherwise matches when two skills share at least one meaningful word token
 *   (e.g. "Java" <-> "Java Programming", "React JS" <-> "React Development",
 *   "UI/UX Design" <-> "UI UX"), while strictly NOT matching unrelated substrings
 *   like "Java" <-> "JavaScript".
 */
@Service
@RequiredArgsConstructor
public class MatchingService {

    private static final int MAX_DIRECT_MATCHES = 20;
    private static final int MAX_CIRCLE_MATCHES = 20;

    private static final Set<String> STOP_WORDS = Set.of(
            "a", "an", "and", "or", "the", "of", "for", "in", "on", "to", "with", "from", "by",
            "basics", "basic", "beginner", "beginners", "intermediate", "advanced",
            "intro", "introduction", "fundamentals", "fundamental", "core", "101",
            "programming", "development", "dev", "coding", "code", "course", "tutorial",
            "learn", "learning", "teach", "teaching", "practice", "skills", "skill", "language"
    );

    private final SkillRepository skillRepository;
    private final UserRepository userRepository;

    static Set<String> coreTokens(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            return Set.of();
        }
        String[] parts = rawName.toLowerCase(Locale.ROOT).split("[^a-z0-9+#]+");
        Set<String> tokens = new HashSet<>();
        for (String p : parts) {
            if (p.length() >= 2 && !STOP_WORDS.contains(p)) {
                tokens.add(p);
            }
        }
        // If everything was filtered out as stop words, fall back to raw alphanumeric words
        if (tokens.isEmpty()) {
            for (String p : parts) {
                if (!p.isBlank()) {
                    tokens.add(p);
                }
            }
        }
        return tokens;
    }

    static boolean skillsMatch(Skill a, Skill b, Map<Long, Set<String>> tokenCache) {
        if (a.getName().equalsIgnoreCase(b.getName())) {
            return true;
        }
        Set<String> ta = tokenCache.computeIfAbsent(a.getId(), id -> coreTokens(a.getName()));
        Set<String> tb = tokenCache.computeIfAbsent(b.getId(), id -> coreTokens(b.getName()));
        for (String token : ta) {
            if (tb.contains(token)) {
                return true;
            }
        }
        return false;
    }

    static int matchScore(Skill a, Skill b, Map<Long, Set<String>> tokenCache) {
        if (a.getName().equalsIgnoreCase(b.getName())) {
            return 100;
        }
        Set<String> ta = tokenCache.computeIfAbsent(a.getId(), id -> coreTokens(a.getName()));
        Set<String> tb = tokenCache.computeIfAbsent(b.getId(), id -> coreTokens(b.getName()));
        int shared = 0;
        for (String token : ta) {
            if (tb.contains(token)) {
                shared++;
            }
        }
        return shared * 10;
    }

    @Transactional(readOnly = true)
    public MatchingDTO.MatchesResponse findMatchesForUser(String username) {
        User me = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        Long myId = me.getId();

        List<Skill> allSkills = skillRepository.findAllWithOwner().stream()
                .filter(Skill::isActive)
                .toList();

        Map<Long, Set<String>> tokenCache = new HashMap<>();
        Map<Long, List<Skill>> teachByUser = new HashMap<>();
        Map<Long, List<Skill>> learnByUser = new HashMap<>();

        for (Skill s : allSkills) {
            Long uid = s.getOwner().getId();
            if (s.getIntent() == Skill.SkillIntent.TEACH) {
                teachByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(s);
            } else {
                learnByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(s);
            }
        }

        List<Skill> myTeachSkills = teachByUser.getOrDefault(myId, List.of());
        List<Skill> myLearnSkills = learnByUser.getOrDefault(myId, List.of());

        if (myTeachSkills.isEmpty() || myLearnSkills.isEmpty()) {
            return MatchingDTO.MatchesResponse.builder()
                    .directMatches(List.of())
                    .circleMatches(List.of())
                    .build();
        }

        // Which of my TEACH skills can match what each user B wants to LEARN
        Map<Long, List<Skill>> iCanTeachTo = new HashMap<>();
        for (Skill mySkill : myTeachSkills) {
            for (Map.Entry<Long, List<Skill>> entry : learnByUser.entrySet()) {
                Long bId = entry.getKey();
                if (bId.equals(myId)) continue;
                boolean wantsMine = entry.getValue().stream()
                        .anyMatch(bLearn -> skillsMatch(mySkill, bLearn, tokenCache));
                if (wantsMine) {
                    iCanTeachTo.computeIfAbsent(bId, k -> new ArrayList<>()).add(mySkill);
                }
            }
        }

        // --- 1. DIRECT SWAPS FIRST (exact matches ranked ahead of word matches) ---
        record ScoredDirect(int score, MatchingDTO.DirectMatch match) {}
        List<ScoredDirect> scoredDirect = new ArrayList<>();
        Set<String> seenDirect = new HashSet<>();

        for (Map.Entry<Long, List<Skill>> entry : iCanTeachTo.entrySet()) {
            Long bId = entry.getKey();
            List<Skill> bTeachSkills = teachByUser.getOrDefault(bId, List.of());

            for (Skill bSkill : bTeachSkills) {
                int learnScore = 0;
                for (Skill myLearn : myLearnSkills) {
                    int s = matchScore(myLearn, bSkill, tokenCache);
                    if (s > learnScore) learnScore = s;
                }
                if (learnScore == 0) continue;

                for (Skill mySkill : entry.getValue()) {
                    String key = bId + ":" + mySkill.getId() + ":" + bSkill.getId();
                    if (!seenDirect.add(key)) continue;

                    int teachScore = learnByUser.getOrDefault(bId, List.of()).stream()
                            .mapToInt(bLearn -> matchScore(mySkill, bLearn, tokenCache))
                            .max()
                            .orElse(0);
                    User b = bSkill.getOwner();
                    scoredDirect.add(new ScoredDirect(
                            teachScore + learnScore,
                            MatchingDTO.DirectMatch.builder()
                                    .partnerId(b.getId())
                                    .partnerUsername(b.getUsername())
                                    .partnerDisplayName(b.getDisplayName() != null ? b.getDisplayName() : b.getUsername())
                                    .youTeach(toLeg(me, b, mySkill))
                                    .theyTeach(toLeg(b, me, bSkill))
                                    .build()
                    ));
                }
            }
        }

        scoredDirect.sort((a, b) -> Integer.compare(b.score(), a.score()));
        List<MatchingDTO.DirectMatch> directMatches = scoredDirect.stream()
                .limit(MAX_DIRECT_MATCHES)
                .map(ScoredDirect::match)
                .toList();

        // --- 2. THREE-PERSON CIRCLES (me -> B -> C -> me) ---
        List<MatchingDTO.CircleMatch> circleMatches = new ArrayList<>();
        Set<String> seenCircles = new HashSet<>();

        List<Skill> cSkillsForMe = new ArrayList<>();
        for (Map.Entry<Long, List<Skill>> entry : teachByUser.entrySet()) {
            if (entry.getKey().equals(myId)) continue;
            for (Skill s : entry.getValue()) {
                if (myLearnSkills.stream().anyMatch(myLearn -> skillsMatch(myLearn, s, tokenCache))) {
                    cSkillsForMe.add(s);
                }
            }
        }

        outer:
        for (Map.Entry<Long, List<Skill>> bEntry : iCanTeachTo.entrySet()) {
            Long bId = bEntry.getKey();
            List<Skill> bTeaches = teachByUser.getOrDefault(bId, List.of());
            if (bTeaches.isEmpty()) continue;

            for (Skill cSkill : cSkillsForMe) {
                User c = cSkill.getOwner();
                Long cId = c.getId();
                if (cId.equals(bId) || cId.equals(myId)) continue;

                List<Skill> cWants = learnByUser.getOrDefault(cId, List.of());
                if (cWants.isEmpty()) continue;

                for (Skill bSkill : bTeaches) {
                    boolean cMatches = cWants.stream()
                            .anyMatch(cw -> skillsMatch(bSkill, cw, tokenCache));
                    if (!cMatches) continue;

                    User b = bSkill.getOwner();
                    for (Skill mySkill : bEntry.getValue()) {
                        String key = bId + ":" + cId + ":" + mySkill.getId()
                                + ":" + bSkill.getId() + ":" + cSkill.getId();
                        if (!seenCircles.add(key)) continue;

                        circleMatches.add(MatchingDTO.CircleMatch.builder()
                                .legs(List.of(
                                        toLeg(me, b, mySkill),
                                        toLeg(b, c, bSkill),
                                        toLeg(c, me, cSkill)
                                ))
                                .build());
                        if (circleMatches.size() >= MAX_CIRCLE_MATCHES) {
                            break outer;
                        }
                    }
                }
            }
        }

        return MatchingDTO.MatchesResponse.builder()
                .directMatches(directMatches)
                .circleMatches(circleMatches)
                .build();
    }

    private MatchingDTO.SkillLeg toLeg(User from, User to, Skill skill) {
        return MatchingDTO.SkillLeg.builder()
                .fromUserId(from.getId())
                .fromUsername(from.getUsername())
                .toUserId(to.getId())
                .toUsername(to.getUsername())
                .skillId(skill.getId())
                .skillName(skill.getName())
                .skillDisplayName(skill.getDisplayName() != null ? skill.getDisplayName() : skill.getName())
                .build();
    }
}
