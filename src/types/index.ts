/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' | 'LIBRARIAN' | 'ACCOUNTANT';

export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_IN_THE_BLANK';

export interface User {
  id: string;
  username: string;
  password?: string; // Stored server-side, stripped from client payloads
  role: UserRole;
  firstName: string;
  lastName: string;
  otherName?: string;
  name?: string;
  email?: string;
  phone?: string;
  status: boolean; // active/deactivated
  admissionNo?: string; // student-only
  classId?: string; // student-only
  armId?: string; // student-only
  parentPhone?: string; // student-only
  createdAt: string;
}

export interface SchoolSetting {
  schoolName: string;
  schoolLogo?: string;
  currentSession: string; // e.g. 2025/2026
  currentTerm: string; // First Term, Second Term, Third Term
  address?: string;
  passMark: number; // default e.g. 50
  allowScientificCalc: boolean;
  releaseResultsImmediately: boolean; // default: true, can be false
  allowReviewMissedAnswers: boolean; // default: true, can be false
  examActivationPassword?: string; // Server-side only: read from cbt_school_settings.exam_activation_password
  examActivationPasswordConfigured?: boolean; // Client-safe indicator that DB password is set
}

export interface Class {
  id: string;
  name: string; // e.g. "JSS 1", "SS 3", "100 Level"
}

export interface Subject {
  id: string;
  name: string; // e.g. "Mathematics", "English Language"
  code?: string;
}

export interface Arm {
  id: string;
  name: string; // e.g. "A", "B", "Gold", "Silver"
}

export interface Question {
  id: string;
  subjectId: string;
  classId?: string;
  term?: string;
  session?: string;
  type: QuestionType;
  content: string; // Supports text/HTML/LaTeX
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  correctAnswer: string; // "A", "B", "C", "D", "TRUE", "FALSE", or fill-in-the-blank text
  explanation?: string;
  marks: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic?: string;
  teacherId?: string;
  createdBy?: string;
  createdAt: string;
}

export interface ExamToken {
  token: string; // 7-char alphanumeric uppercase e.g. 'A7K9X2B'
  status: 'unused' | 'used';
  usedBy?: string; // student username or ID
  usedAt?: string;
}

export interface ViolationLog {
  timestamp: string;
  type: 'FULLSCREEN_EXIT' | 'TAB_SWITCH' | 'WINDOW_BLUR' | 'FOCUS_LOST' | 'DEV_TOOLS';
  explanation: string;
}

export type ExamType = 'OBJECTIVE_ONLY' | 'THEORY_ONLY' | 'HYBRID';

export interface TheorySubPart {
  id: string;
  label: string; // e.g. "a", "b", "c", "1a", "1b"
  content: string; // question text / prompt
  marks: number; // marks for this specific sub-part
}

export type TheorySubQuestion = TheorySubPart;

export interface TheoryQuestion {
  id: string;
  questionNumber: number; // 1, 2, 3...
  questionType?: 'DIRECT' | 'SUB_QUESTIONS';
  hasSubParts?: boolean;
  content: string; // question text / instructions
  marks: number; // total marks allocated for this question
  isCompulsory: boolean; // compulsory or optional
  subParts?: TheorySubPart[];
  subQuestions?: TheorySubQuestion[];
}

export interface TheoryConfig {
  totalTheoryMarks: number; // e.g. 40
  totalQuestionsToAnswer?: number; // total questions a candidate must answer (e.g. 3)
  requiredQuestionsCount?: number; // alias for totalQuestionsToAnswer
  instructions?: string; // e.g. "Answer 3 questions in all. Question 1 is compulsory."
  questions: TheoryQuestion[];
}

export interface StudentTheoryResponse {
  questionId: string;
  text?: string; // plain or HTML candidate essay response
  directAnswer?: string; // rich text formatted HTML
  subPartTexts?: Record<string, string>; // subPartId -> response text
  subAnswers?: Record<string, string>; // subQuestionId -> rich text HTML
  isAttempted?: boolean;
}

export interface TheoryQuestionGrade {
  questionId: string;
  score?: number; // awarded score for question
  awardedMarks?: number; // alias for score
  subPartScores?: Record<string, number>; // subPartId -> awarded marks
  subMarks?: Record<string, number>; // subQuestionId -> awardedMarks
  feedback?: string;
}

export interface Exam {
  id: string;
  title: string;
  subjectId: string;
  classId: string;
  armId?: string; // Optional stream/arm ID, or empty/'ALL' for whole class
  armName?: string;
  teacherId: string;
  duration: number; // in minutes
  startTime: string; // ISO DateTime
  endTime: string; // ISO DateTime
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  isPublished: boolean;
  isApproved?: boolean; // admin approved exam start
  isCompleted?: boolean; // admin marked exam as completed (closed entirely)
  tokens?: ExamToken[]; // generated candidate entrance tokens
  enforceFullScreen: boolean;
  allowCalculator: 'none' | 'normal' | 'scientific';
  passMark: number;
  totalMarks?: number;
  instructions?: string;
  questionIds: string[]; // List of question IDs linked to this exam (for OBJ section)
  examType?: ExamType; // 'OBJECTIVE_ONLY' | 'THEORY_ONLY' | 'HYBRID' (default: 'OBJECTIVE_ONLY')
  totalObjectiveMarks?: number; // e.g. 30
  totalTheoryMarks?: number; // e.g. 40
  theoryConfig?: TheoryConfig;
  releaseResultsImmediately?: boolean; // Set by teacher during creation/editing (default false)
  resultsReleased?: boolean; // Set by teacher to release result scores
  allowReviewMissedAnswers?: boolean; // Set by teacher (candidates can review once exam is completed by admin)
  isMock?: boolean; // True when running an AI-generated mock exam
  allowRetakes?: boolean; // True when teacher allows multiple attempts
  term?: string;
  session?: string;
  createdAt: string;
}

export interface ClassSubject {
  id: string;
  classId: string;
  subjectId: string;
  armId?: string | null; // specific stream/arm ID, or null/'ALL' if General
  isGeneral?: boolean; // true if general across all streams, false if specific to armId
  className?: string;
  armName?: string;
  subjectName?: string;
  subjectCode?: string;
  createdAt?: string;
}

export interface ClassSubjectTeacherAssignment {
  id: string;
  classId: string;
  armId?: string | null; // specific stream/arm ID, or null/'ALL' for all streams
  subjectId: string;
  teacherId: string;
  className?: string;
  armName?: string;
  subjectName?: string;
  teacherName?: string;
}

export interface Result {
  id: string;
  examId: string;
  studentId: string;
  subjectId?: string;
  classId?: string;
  armId?: string | null;
  term?: string;
  session?: string;
  startedAt?: string;
  score: number;
  totalPossible: number;
  examType?: ExamType;
  objectiveScore?: number;
  objectiveTotalPossible?: number;
  theoryScore?: number;
  theoryTotalPossible?: number;
  responses: Record<string, string>; // questionId -> studentOption (OBJ)
  theoryResponses?: Record<string, StudentTheoryResponse>; // questionId -> StudentTheoryResponse
  theoryMarks?: Record<string, TheoryQuestionGrade>; // questionId -> TheoryQuestionGrade
  theoryFeedback?: string; // Overall teacher feedback / examiner remarks
  isTheoryMarked?: boolean;
  markedBy?: string;
  markedAt?: string;
  timeSpent: number; // in seconds
  submittedAt: string;
  status: 'ongoing' | 'submitted' | 'completed' | 'in_progress' | 'started';
  violations: number; // count of fullscreen/tab escape warnings
  violationLogs?: ViolationLog[]; // detailed instances of violations with explanations
  malpracticeDecision?: 'NONE' | 'FAILED' | 'RESEAT_ALLOWED' | 'CANCELLED'; // Decision made by admin
  adminDecisionNotes?: string;
  resultsReleased?: boolean;
  isCompleted?: boolean;
  allowReviewMissedAnswers?: boolean;
  isCancelled?: boolean;
  cancellationReason?: string;
  lastHeartbeatAt?: string;
  extraTimeSeconds?: number;
  isPaused?: boolean;
  pauseReason?: string;
  proctorMessage?: string;
  proctorMessageAt?: string;
  answeredCount?: number;
  studentName?: string;
  admissionNo?: string;
  studentAdmissionNo?: string;
  className?: string;
  subjectName?: string;
  examTitle?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  role: UserRole;
  action: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface StudentInquiry {
  id: string;
  studentId: string;
  studentName: string;
  classId?: string;
  className?: string;
  subjectId?: string;
  subjectName?: string;
  topic?: string;
  assignedTeacherId?: string;
  assignedTeacherName?: string;
  examId?: string;
  examTitle?: string;
  questionIndex?: number;
  title: string;
  questionContent: string; // Rich text HTML with KaTeX formulas
  status: 'OPEN' | 'ANSWERED' | 'RESOLVED';
  teacherReply?: string; // Rich text HTML with KaTeX formulas
  repliedBy?: string;
  repliedByName?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface ClassMonitor {
  id: string;
  classId: string;
  studentId: string;
  studentName?: string;
  assignedBy?: string;
  permissions?: {
    canMuteMembers?: boolean;
    canDeleteMessages?: boolean;
    canPinMessages?: boolean;
    canCreateAnnouncements?: boolean;
    canManageMockExams?: boolean;
    canEditMockExams?: boolean;
  };
  createdAt: string;
}

export interface StudyGroup {
  id: string;
  name: string;
  description?: string;
  type: 'CLASS_DEFAULT' | 'STUDENT_CUSTOM';
  isClassGroup?: boolean;
  classId: string;
  className?: string;
  armId?: string; // specific stream/arm if applicable
  subjectId: string;
  subjectName?: string;
  subjects?: Array<{ id: string; name: string; teacherId?: string; teacherName?: string }>;
  teacherId?: string;
  teacherName?: string;
  creatorId: string;
  creatorName: string;
  groupLeaderId: string;
  groupLeaderName: string;
  adminIds: string[]; // Teacher, Leader, and Class Monitors
  memberIds: string[]; // Classmates enrolled in same class & stream
  isSuspended?: boolean;
  isLocked?: boolean; // When true, only admins (teacher, leader, monitor) can post
  mentionAllPermission?: 'ALL' | 'ADMINS_ONLY'; // Control who can use @all
  canCreatePolls?: 'ALL' | 'ADMINS_ONLY'; // Control who can create polls & questionnaires
  createdAt: string;
}

export interface ThinkingAnswer {
  studentId: string;
  studentName: string;
  answerText: string;
  submittedAt: string;
}

export interface AnonymousAnswer {
  answerText: string;
  submittedAt: string;
}

export interface PollOption {
  id: string;
  text: string;
  voterIds: string[];
  voters?: Array<{ id: string; name: string }>;
}

export interface PollData {
  question: string;
  options: PollOption[];
  totalVotes?: number;
}

export interface QuestionnaireQuestion {
  id: string;
  question: string;
  type: 'MULTIPLE_CHOICE' | 'TEXT' | 'RATING_1_5';
  options?: string[];
}

export interface QuestionnaireResponse {
  respondentId: string;
  respondentName: string;
  answers: { questionId: string; answer: string }[];
  submittedAt: string;
}

export interface QuestionnaireData {
  title: string;
  description?: string;
  questions: QuestionnaireQuestion[];
  responses?: QuestionnaireResponse[];
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string; // Rich text HTML
  type: 'TEXT' | 'LINK' | 'ATTACHMENT' | 'YOUTUBE' | 'THINKING_PROMPT' | 'ANONYMOUS_PROMPT' | 'POLL' | 'QUESTIONNAIRE' | 'MOCK_EXAM_ANNOUNCEMENT';
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: number;
  youtubeId?: string;
  thinkingAnswers?: ThinkingAnswer[]; // Visible ONLY to the teacher/creator
  anonymousAnswers?: AnonymousAnswer[]; // Visible to everyone or teacher, without student names/IDs
  replyTo?: {
    id: string;
    senderName: string;
    content: string;
  };
  pollData?: PollData;
  questionnaireData?: QuestionnaireData;
  targetedMemberIds?: string[]; // If specified, ONLY these members (plus sender & group admins) see this message
  isConfidentialTarget?: boolean;
  mockExamId?: string;
  mockExamTitle?: string;
  mockExamDuration?: number;
  mockExamQuestionCount?: number;
  createdAt: string;
}

export interface MockExamQuestion {
  id: string;
  content: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
  marks: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  topic?: string;
}

export interface MockExam {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className?: string;
  armId?: string;
  studyGroupId?: string;
  studyGroupName?: string;
  creatorId: string;
  creatorName: string;
  creatorRole: 'STUDENT' | 'TEACHER';
  duration: number; // in minutes
  questions: MockExamQuestion[];
  isClosed?: boolean;
  allowRetakes?: boolean; // When true, teacher leaves it open for unlimited attempts and instant answer reviews
  isPersonalOnly?: boolean; // When created by an individual student outside a group chat
  canEdit?: boolean;
  canViewResults?: boolean;
  createdAt: string;
}

export interface MockExamResult {
  id: string;
  mockExamId: string;
  mockExamTitle: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  studyGroupId?: string;
  studentId: string;
  studentName: string;
  admissionNo?: string;
  score: number;
  totalPossible: number;
  percentage: number;
  timeSpent: number; // in seconds
  responses: Record<string, string>; // questionId -> selectedOption
  submittedAt: string;
  canReview?: boolean;
}

export interface NotificationItem {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole | 'CLASS_MONITOR' | string;
  title: string;
  message: string;
  type?: string;
  targetType: 'ALL' | 'ROLE' | 'CLASS' | 'SUBJECT' | 'GROUP' | 'USER';
  targetId?: string; // specific classId, subjectId, groupId, or userId
  readBy?: string[]; // user IDs who have read the notification
  isRead?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

