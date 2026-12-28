# Run after independent_check.py. See README.md for the DESeq2 container.
suppressPackageStartupMessages(library(DESeq2))
args <- commandArgs(trailingOnly = TRUE)
stopifnot(length(args) == 2L)
samples <- read.delim(args[1], stringsAsFactors = FALSE)
tables <- lapply(file.path(args[2], samples$file), read.delim)
genes <- tables[[1]]$gene_id
stopifnot(length(genes) == 63677L, all(vapply(tables, function(x) identical(x$gene_id, genes), logical(1))))
mat <- do.call(cbind, lapply(tables, function(x) x$count))
rownames(mat) <- genes
colnames(mat) <- sub("\\.tabular$", "", samples$file)
lines <- match(samples$cell_line, unique(samples$cell_line))
gene <- "ENSG00000103196"

fit <- function(label, design, codes) {
    meta <- data.frame(
        Replicate = factor(codes, levels = unique(codes)),
        Condition = factor(samples$Condition, levels = c("untreated", "dex")),
        row.names = colnames(mat)
    )
    stopifnot(all(table(meta$Replicate, meta$Condition) == 1))
    dds <- DESeqDataSetFromMatrix(mat, meta, design)
    dds <- DESeq(dds, quiet = TRUE)
    result <- results(dds, contrast = c("Condition", "dex", "untreated"))
    selected <- !is.na(result$padj) & result$padj < 0.05 & abs(result$log2FoldChange) > 1
    cat(label, sum(selected), "genes pass both cutoffs\n")
    print(as.data.frame(result[gene, ]), digits = 10)
    print(counts(dds, normalized = TRUE)[gene, ], digits = 10)
    list(effect = result$log2FoldChange, se = result$lfcSE, padj = result$padj, size = sizeFactors(dds))
}

print(packageVersion("DESeq2"))
paired <- fit("Matched", ~ Replicate + Condition, lines)
unpaired <- fit("Ignoring cell line", ~ Condition, lines)
relabeled <- fit("Relabeled", ~ Replicate + Condition, c(3, 1, 4, 2)[lines])
stopifnot(isTRUE(all.equal(paired, relabeled)), isTRUE(all.equal(paired$size, unpaired$size)))
