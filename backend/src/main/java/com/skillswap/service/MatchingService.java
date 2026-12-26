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
 * All matching uses lowercase normalized skill.name on active TEACH/LEARN skills.
 */
@Service
@RequiredArgsConstructor
public class MatchingService {

    private static final int MAX_DIRECT_MATCHES = 20;
    private static final int MAX_CIRCLE_MATCHES = 20;

    private final SkillRepository skillRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public MatchingDTO.MatchesResponse findMatchesForUser(String username) {
        User me = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        Long myId = me.getId();

        List<Skill> allSkills = skillRepository.findAllWithOwner().stream()
                .filter(Skill::isActive)
                .toList();

        // Group active skills by userId -> TEACH / LEARN maps keyed by normalized skill name
        Map<Long, List<Skill>> teachByUser = new HashMap<>();
        Map<Long, Set<String>> learnNamesByUser = new HashMap<>();
        Map<String, List<Skill>> teachersBySkillName = new HashMap<>();

        for (Skill s : allSkills) {
            Long uid = s.getOwner().getId();
            if (s.getIntent() == Skill.SkillIntent.TEACH) {
                teachByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(s);
                teachersBySkillName.computeIfAbsent(s.getName(), k -> new ArrayList<>()).add(s);
            } else {
                learnNamesByUser.computeIfAbsent(uid, k -> new HashSet<>()).add(s.getName());
            }
        }

        List<Skill> myTeachSkills = teachByUser.getOrDefault(myId, List.of());
        Set<String> myLearnNames = learnNamesByUser.getOrDefault(myId, Set.of());

        if (myTeachSkills.isEmpty() || myLearnNames.isEmpty()) {
            return MatchingDTO.MatchesResponse.builder()
                    .directMatches(List.of())
                    .circleMatches(List.of())
                    .build();
        }

        // --- 1. DIRECT SWAPS FIRST ---
        List<MatchingDTO.DirectMatch> directMatches = new ArrayList<>();
        Set<String> seenDirect = new HashSet<>();

        // Which skills I can teach each user B
        Map<Long, List<Skill>> iCanTeachTo = new HashMap<>();
        for (Skill mySkill : myTeachSkills) {
            for (Map.Entry<Long, Set<String>> entry : learnNamesByUser.entrySet()) {
                Long bId = entry.getKey();
                if (!bId.equals(myId) && entry.getValue().contains(mySkill.getName())) {
                    iCanTeachTo.computeIfAbsent(bId, k -> new ArrayList<>()).add(mySkill);
                }
            }
        }

        for (Map.Entry<Long, List<Skill>> entry : iCanTeachTo.entrySet()) {
            Long bId = entry.getKey();
            List<Skill> bTeachSkills = teachByUser.getOrDefault(bId, List.of());

            for (Skill bSkill : bTeachSkills) {
                if (!myLearnNames.contains(bSkill.getName())) {
                    continue;
                }
                for (Skill mySkill : entry.getValue()) {
                    String key = bId + ":" + mySkill.getId() + ":" + bSkill.getId();
                    if (!seenDirect.add(key)) {
                        continue;
                    }
                    User b = bSkill.getOwner();
                    directMatches.add(MatchingDTO.DirectMatch.builder()
                            .partnerId(b.getId())
                            .partnerUsername(b.getUsername())
                            .partnerDisplayName(b.getDisplayName() != null ? b.getDisplayName() : b.getUsername())
                            .youTeach(toLeg(me, b, mySkill))
                            .theyTeach(toLeg(b, me, bSkill))
                            .build());
                    if (directMatches.size() >= MAX_DIRECT_MATCHES) {
                        break;
                    }
                }
                if (directMatches.size() >= MAX_DIRECT_MATCHES) {
                    break;
                }
            }
            if (directMatches.size() >= MAX_DIRECT_MATCHES) {
                break;
            }
        }

        // --- 2. THREE-PERSON CIRCLES (me -> B -> C -> me) ---
        List<MatchingDTO.CircleMatch> circleMatches = new ArrayList<>();
        Set<String> seenCircles = new HashSet<>();

        // Precompute candidate C -> me legs (anyone C who teaches something I want to learn)
        List<Skill> cSkillsForMe = new ArrayList<>();
        for (String want : myLearnNames) {
            for (Skill s : teachersBySkillName.getOrDefault(want, List.of())) {
                if (!s.getOwner().getId().equals(myId)) {
                    cSkillsForMe.add(s);
                }
            }
        }

        outer:
        for (Map.Entry<Long, List<Skill>> bEntry : iCanTeachTo.entrySet()) {
            Long bId = bEntry.getKey();
            List<Skill> bTeaches = teachByUser.getOrDefault(bId, List.of());
            if (bTeaches.isEmpty()) {
                continue;
            }

            for (Skill cSkill : cSkillsForMe) {
                User c = cSkill.getOwner();
                Long cId = c.getId();
                if (cId.equals(bId) || cId.equals(myId)) {
                    continue;
                }
                Set<String> cWants = learnNamesByUser.getOrDefault(cId, Set.of());
                if (cWants.isEmpty()) {
                    continue;
                }

                for (Skill bSkill : bTeaches) {
                    if (!cWants.contains(bSkill.getName())) {
                        continue;
                    }
                    User b = bSkill.getOwner();
                    for (Skill mySkill : bEntry.getValue()) {
                        String key = bId + ":" + cId + ":" + mySkill.getId()
                                + ":" + bSkill.getId() + ":" + cSkill.getId();
                        if (!seenCircles.add(key)) {
                            continue;
                        }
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
