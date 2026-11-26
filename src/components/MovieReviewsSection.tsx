import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StarRating } from './StarRating';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { movieApi } from '../services/api';
import { Review } from '../types/models';

interface MovieReviewsSectionProps {
  movieId: string | number;
  reviews: Review[];
  onReviewsChange: React.Dispatch<React.SetStateAction<Review[]>>;
}

type ReviewApiExtended = typeof movieApi & {
  updateReview?: (
    reviewId: string | number,
    payload: Partial<Review>
  ) => Promise<Review>;
  deleteReview?: (reviewId: string | number) => Promise<void>;
};

const getApiBaseUrl = (): string => {
  const envUrl =
    process.env.EXPO_PUBLIC_API_URL ||
    process.env.EXPO_PUBLIC_JSON_SERVER_URL ||
    'http://localhost:3000';
  return envUrl.replace(/\/+$/, '');
};

export function MovieReviewsSection({
  movieId,
  reviews,
  onReviewsChange,
}: MovieReviewsSectionProps) {
  const { theme } = useTheme();
  const { user } = useAuth();

  const normalizedMovieId = String(movieId);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editComment, setEditComment] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const handleAddReview = async () => {
    const trimmed = reviewComment.trim();
    if (!trimmed) return;

    setSubmittingReview(true);
    try {
      const created = await movieApi.createReview({
        movieId: normalizedMovieId,
        userName: user?.name || 'İstifadəçi',
        rating: reviewRating,
        comment: trimmed,
      });
      onReviewsChange((prev) => [created, ...prev]);
      setReviewComment('');
      setReviewRating(5);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleStartEdit = (rev: Review) => {
    setEditingReviewId(String(rev.id));
    setEditComment(rev.comment);
    setEditRating(Number(rev.rating) || 5);
  };

  const handleCancelEdit = () => {
    setEditingReviewId(null);
    setEditComment('');
    setEditRating(5);
  };

  const handleSaveEdit = async (rev: Review) => {
    const trimmed = editComment.trim();
    if (!trimmed) return;

    setSavingEdit(true);
    try {
      const apiExt = movieApi as ReviewApiExtended;
      const updatedPayload: Partial<Review> = {
        ...rev,
        movieId: normalizedMovieId,
        rating: editRating,
        comment: trimmed,
      };

      let savedReview: Review;
      if (typeof apiExt.updateReview === 'function') {
        savedReview = await apiExt.updateReview(rev.id, updatedPayload);
      } else {
        const res = await fetch(
          `${getApiBaseUrl()}/reviews/${encodeURIComponent(String(rev.id))}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedPayload),
          }
        );
        if (!res.ok) {
          throw new Error('Rəy yenilənmədi');
        }
        savedReview = (await res.json()) as Review;
      }

      onReviewsChange((prev) =>
        prev.map((item) =>
          String(item.id) === String(rev.id) ? { ...item, ...savedReview } : item
        )
      );
      handleCancelEdit();
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId: string | number) => {
    const idStr = String(reviewId);
    setDeletingReviewId(idStr);
    try {
      const apiExt = movieApi as ReviewApiExtended;
      if (typeof apiExt.deleteReview === 'function') {
        await apiExt.deleteReview(reviewId);
      } else {
        const res = await fetch(
          `${getApiBaseUrl()}/reviews/${encodeURIComponent(idStr)}`,
          {
            method: 'DELETE',
          }
        );
        if (!res.ok) {
          throw new Error('Rəy silinmədi');
        }
      }

      onReviewsChange((prev) =>
        prev.filter((item) => String(item.id) !== idStr)
      );
      if (editingReviewId === idStr) {
        handleCancelEdit();
      }
    } finally {
      setDeletingReviewId(null);
    }
  };

  return (
    <View
      style={[
        styles.sectionCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
        Rəy Yaz ({reviews.length})
      </Text>

      <View style={styles.reviewRatingRow}>
        <Text
          style={[
            styles.reviewRatingLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          Qiymət:
        </Text>
        <StarRating
          rating={reviewRating}
          size={20}
          editable
          onChange={setReviewRating}
        />
      </View>

      <TextInput
        value={reviewComment}
        onChangeText={setReviewComment}
        placeholder="Film haqqında fikirlərini yaz..."
        placeholderTextColor={theme.colors.textSecondary}
        multiline
        numberOfLines={3}
        style={[
          styles.reviewInput,
          {
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            color: theme.colors.text,
            borderRadius: theme.radius.sm,
          },
        ]}
      />

      <TouchableOpacity
        activeOpacity={0.85}
        disabled={submittingReview || !reviewComment.trim()}
        onPress={() => void handleAddReview()}
        style={[
          styles.submitReviewBtn,
          {
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radius.sm,
            opacity: submittingReview || !reviewComment.trim() ? 0.6 : 1,
          },
        ]}
      >
        {submittingReview ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.submitReviewText}>Rəyi Əlavə Et</Text>
        )}
      </TouchableOpacity>

      {reviews.map((rev) => {
        const revIdStr = String(rev.id);
        const isEditing = editingReviewId === revIdStr;
        const isDeleting = deletingReviewId === revIdStr;

        return (
          <View
            key={revIdStr}
            style={[
              styles.reviewItem,
              { borderTopColor: theme.colors.border },
            ]}
          >
            <View style={styles.reviewHeader}>
              <Text style={[styles.reviewAuthor, { color: theme.colors.text }]}>
                {rev.userName}
              </Text>
              <StarRating
                rating={isEditing ? editRating : rev.rating}
                size={isEditing ? 18 : 14}
                editable={isEditing}
                onChange={setEditRating}
              />
            </View>

            {isEditing ? (
              <View style={styles.editBox}>
                <TextInput
                  value={editComment}
                  onChangeText={setEditComment}
                  multiline
                  numberOfLines={3}
                  style={[
                    styles.reviewInput,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                      color: theme.colors.text,
                      borderRadius: theme.radius.sm,
                    },
                  ]}
                />
                <View style={styles.editActionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleCancelEdit}
                    style={[
                      styles.editActionBtn,
                      {
                        backgroundColor: theme.colors.background,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.editActionBtnText,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      Ləğv et
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={savingEdit || !editComment.trim()}
                    onPress={() => void handleSaveEdit(rev)}
                    style={[
                      styles.editActionBtn,
                      {
                        backgroundColor: theme.colors.primary,
                        borderColor: theme.colors.primary,
                        opacity: savingEdit || !editComment.trim() ? 0.6 : 1,
                      },
                    ]}
                  >
                    {savingEdit ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text
                        style={[
                          styles.editActionBtnText,
                          { color: '#FFFFFF' },
                        ]}
                      >
                        Yadda saxla
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                <Text
                  style={[
                    styles.reviewComment,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {rev.comment}
                </Text>

                <View style={styles.reviewFooterActions}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => handleStartEdit(rev)}
                    style={styles.reviewActionLink}
                  >
                    <Ionicons
                      name="create-outline"
                      size={15}
                      color={theme.colors.primary}
                    />
                    <Text
                      style={[
                        styles.reviewActionText,
                        { color: theme.colors.primary },
                      ]}
                    >
                      Redaktə et
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={isDeleting}
                    onPress={() => void handleDeleteReview(rev.id)}
                    style={styles.reviewActionLink}
                  >
                    {isDeleting ? (
                      <ActivityIndicator
                        size="small"
                        color={theme.colors.danger}
                      />
                    ) : (
                      <>
                        <Ionicons
                          name="trash-outline"
                          size={15}
                          color={theme.colors.danger}
                        />
                        <Text
                          style={[
                            styles.reviewActionText,
                            { color: theme.colors.danger },
                          ]}
                        >
                          Sil
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  reviewRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  reviewRatingLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  reviewInput: {
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    minHeight: 76,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  submitReviewBtn: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitReviewText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  reviewItem: {
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  reviewAuthor: {
    fontSize: 14,
    fontWeight: '700',
  },
  reviewComment: {
    fontSize: 13,
    lineHeight: 19,
  },
  reviewFooterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 10,
  },
  reviewActionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  editBox: {
    marginTop: 6,
  },
  editActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  editActionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});